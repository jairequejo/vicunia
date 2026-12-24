import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const owner = "11111111-1111-4111-8111-111111111111";
const outsider = "22222222-2222-4222-8222-222222222222";
const unverified = "33333333-3333-4333-8333-333333333333";

async function as(role, id = "") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.exec(`set role ${role}`);
}

before(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    create table storage.buckets(id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id bigint generated always as identity primary key,
      bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated;
    grant select, insert, update, delete on storage.objects to anon, authenticated;
    grant usage on sequence storage.objects_id_seq to anon, authenticated;
    insert into auth.users values
      ('${owner}', 'vicuniacax@gmail.com', now()),
      ('${outsider}', 'otra-persona@example.invalid', now()),
      ('${unverified}', 'vicuniacax@gmail.com', null);
  `);
  for (const name of ["setup_catalogo.sql", "actualizar_catalogo.sql", "ACTIVAR_PANEL_COMPLETO.sql", "ACTUALIZAR_FILAMENTOS_STOCK.sql",
    "MATERIALES_Y_BORRAR_FILAMENTOS.sql", "MATERIALES_Y_BORRAR_FILAMENTOS.sql",
    "ACTIVAR_PEDIDOS.sql", "ACTIVAR_PEDIDOS.sql"]) {
    await db.exec(await readFile(new URL(`../../supabase/${name}`, import.meta.url), "utf8"));
  }
  await db.exec("insert into public.catalogo_modelos(id,nombre,categoria,publicado) values('borrador-privado','Borrador','Pruebas',false)");
  await db.exec("insert into public.catalogo_colores(id,nombre,hex,emoji,activo) values('oculto','Oculto','#123456','🎨',false),('visible','Visible','#B9A7FC','💜',true)");
});
after(async () => { await db.close(); });

test("visitante solo ve productos publicados y colores activos", async () => {
  await as("anon");
  assert.equal((await db.query("select * from public.catalogo_modelos where id='borrador-privado'")).rows.length, 0);
  assert.equal((await db.query("select * from public.catalogo_colores")).rows.length, 18);
  await assert.rejects(db.exec("insert into public.catalogo_modelos(id,nombre,categoria) values('ataque','No','No')"), /permission denied/);
});

test("tener una sesión no concede permisos de edición", async () => {
  await as("authenticated", outsider);
  assert.equal((await db.query("select public.vicunia_admin_status() as allowed")).rows[0].allowed, false);
  await assert.rejects(db.exec("insert into public.catalogo_modelos(id,nombre,categoria) values('intruso','No','No')"), /row-level security/);
  assert.equal((await db.query("update public.catalogo_modelos set nombre='Cambio' where id='clickers-nombre-regalo' returning id")).rows.length, 0);
  await assert.rejects(db.exec("insert into public.catalogo_colores(id,nombre,hex) values('intruso','No','#FFFFFF')"), /row-level security/);
});

test("un correo no confirmado no accede al panel", async () => {
  await as("authenticated", unverified);
  assert.equal((await db.query("select public.vicunia_admin_status() as allowed")).rows[0].allowed, false);
});

test("metadatos editables no cambian la autorización", async () => {
  await as("authenticated", outsider);
  await db.query("select set_config('request.jwt.claims', $1, false)",
    [JSON.stringify({ user_metadata: { role: "admin", email: "vicuniacax@gmail.com" } })]);
  assert.equal((await db.query("select public.vicunia_admin_status() as allowed")).rows[0].allowed, false);
  await assert.rejects(db.exec("select * from vicunia_private.admin_emails"), /permission denied/);
});

test("el administrador confirmado puede ver borradores, crear y editar", async () => {
  await as("authenticated", owner);
  assert.equal((await db.query("select public.vicunia_admin_status() as allowed")).rows[0].allowed, true);
  assert.equal((await db.query("select * from public.catalogo_modelos where id='borrador-privado'")).rows.length, 1);
  await db.exec("insert into public.catalogo_modelos(id,nombre,categoria,precio_pen) values('nuevo-admin','Nuevo','Pruebas',null)");
  assert.equal((await db.query("update public.catalogo_modelos set precio_pen=12.50 where id='nuevo-admin' returning precio_pen")).rows[0].precio_pen, "12.50");
  await assert.rejects(db.exec("update public.catalogo_modelos set precio_pen=-1 where id='nuevo-admin'"), /check constraint/);
});

test("el color admite HEX de seis dígitos y valida la disponibilidad", async () => {
  await as("authenticated", owner);
  await db.exec("insert into public.catalogo_colores(id,nombre,hex,emoji,disponibilidad) values('nuevo','Lavanda','#B9A7FC','💜','disponible')");
  await assert.rejects(db.exec("update public.catalogo_colores set hex='red' where id='nuevo'"), /check constraint/);
  await assert.rejects(db.exec("update public.catalogo_colores set disponibilidad='inventado' where id='nuevo'"), /check constraint/);
});

test("el administrador registra material, marca y stock interno del filamento", async () => {
  await as("authenticated", owner);
  await db.exec("update public.catalogo_colores set material='PETG', marca='Sunlu', stock='bajo', stock_nota='Rollo 500 g' where id='nuevo'");
  const row = (await db.query("select material, marca, stock, stock_nota from public.catalogo_colores where id='nuevo'")).rows[0];
  assert.deepEqual(row, { material: "PETG", marca: "Sunlu", stock: "bajo", stock_nota: "Rollo 500 g" });
  await assert.rejects(db.exec("update public.catalogo_colores set material='' where id='nuevo'"), /check constraint/);
  await assert.rejects(db.exec("update public.catalogo_colores set stock='mucho' where id='nuevo'"), /check constraint/);
  await assert.rejects(db.exec("update public.catalogo_colores set marca='" + "x".repeat(61) + "' where id='nuevo'"), /check constraint/);
});

test("admite materiales nuevos con nombre corto", async () => {
  await as("authenticated", owner);
  await db.exec("update public.catalogo_colores set material='Hyper PLA' where id='nuevo'");
  await assert.rejects(db.exec("update public.catalogo_colores set material='" + "x".repeat(41) + "' where id='nuevo'"), /check constraint/);
});

test("solo el administrador borra filamentos y se retiran de los productos", async () => {
  await as("anon");
  await assert.rejects(db.exec("delete from public.catalogo_colores where id='blanco'"), /permission denied/);
  await as("authenticated", outsider);
  assert.equal((await db.query("delete from public.catalogo_colores where id='nuevo' returning id")).rows.length, 0);
  await as("authenticated", owner);
  await db.exec("update public.catalogo_modelos set color_ids='{nuevo,blanco}' where id='borrador-privado'");
  assert.equal((await db.query("delete from public.catalogo_colores where id='nuevo' returning id")).rows.length, 1);
  assert.deepEqual((await db.query("select color_ids from public.catalogo_modelos where id='borrador-privado'")).rows[0].color_ids, ["blanco"]);
});

test("los colores existentes quedan en PLA y stock por confirmar", async () => {
  await as("anon");
  const row = (await db.query("select material, marca, stock from public.catalogo_colores where id='blanco'")).rows[0];
  assert.deepEqual(row, { material: "PLA", marca: "", stock: "por_confirmar" });
});

test("subir imágenes exige administrador y carpeta del catálogo", async () => {
  await as("authenticated", outsider);
  await assert.rejects(db.exec("insert into storage.objects(bucket_id,name) values('vicunia-catalogo','productos/foto.webp')"), /row-level security/);
  await as("authenticated", owner);
  await db.exec("insert into storage.objects(bucket_id,name) values('vicunia-catalogo','productos/foto.webp')");
  await assert.rejects(db.exec("insert into storage.objects(bucket_id,name) values('otro-bucket','productos/foto.webp')"), /row-level security/);
  await assert.rejects(db.exec("insert into storage.objects(bucket_id,name) values('vicunia-catalogo','otra-carpeta/foto.webp')"), /row-level security/);
});

test("nadie desde el panel puede borrar permanentemente productos", async () => {
  await as("authenticated", owner);
  await assert.rejects(db.exec("delete from public.catalogo_modelos where id='nuevo-admin'"), /permission denied/);
});

const orderSql = "select public.crear_pedido($1,$2,$3,$4,$5,$6,$7)";
const uuid = (n) => `44444444-4444-4444-8444-${String(n).padStart(12, "0")}`;
const line = [{ producto: "Clicker", nombre: "Ana", detalle: "3 teclas", cantidad: 2, url: "https://vicuniacax.com/clicker?name=Ana", total: 1 }];

test("un visitante envía su pedido pero no puede leer, cambiar ni borrar ninguno", async () => {
  await as("anon");
  await db.query(orderSql, [uuid(1), "VAAAAA", " Ana ", "987654321", JSON.stringify(line), null, "Gracias"]);
  await db.query(orderSql, [uuid(1), "VAAAAA", "Otra", "987654321", JSON.stringify(line), null, ""]);
  for (const sql of ["select * from public.pedidos", "insert into public.pedidos(codigo,cliente,items) values('VBBBBB','No','[1]')", "update public.pedidos set estado='listo'", "delete from public.pedidos"]) {
    await assert.rejects(db.exec(sql), /permission denied/);
  }
  await as("authenticated", outsider);
  assert.equal((await db.query("select * from public.pedidos")).rows.length, 0);
  assert.equal((await db.query("delete from public.pedidos returning id")).rows.length, 0);
  await assert.rejects(db.exec("insert into public.pedidos(codigo,cliente,items) values('VBBBBB','No va','[1]')"), /row-level security/);
});

test("el administrador atiende pedidos y los datos llegan limpios", async () => {
  await as("anon");
  const sucio = [{ producto: "x".repeat(300), cantidad: "mil", url: "javascript:alert(1)" }, { producto: "" }, { producto: "B", cantidad: 0, url: "https://otro.invalid/" }];
  await db.query(orderSql, [uuid(2), "VCCCCC", "Luis", "987654322", JSON.stringify(sucio), null, ""]);
  await as("authenticated", owner);
  const rows = (await db.query("select * from public.pedidos order by codigo")).rows;
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].cliente, rows[0].origen, rows[0].estado, rows[0].total_pen], ["Ana", "web", "nuevo", null]);
  assert.deepEqual(rows[0].items, [{ producto: "Clicker", nombre: "Ana", detalle: "3 teclas", cantidad: 2, url: "https://vicuniacax.com/clicker?name=Ana" }]);
  assert.deepEqual(rows[1].items.map((i) => [i.producto.length, i.cantidad, i.url]), [[160, 1, ""], [1, 1, ""]]);
  assert.equal((await db.query("update public.pedidos set estado='listo', total_pen=50 where codigo='VAAAAA' returning estado")).rows[0].estado, "listo");
  await assert.rejects(db.exec("update public.pedidos set estado='otro' where codigo='VAAAAA'"), /check constraint/);
  assert.equal((await db.query("delete from public.pedidos where codigo='VCCCCC' returning id")).rows.length, 1);
});

test("la web rechaza pedidos inválidos y limita los repetidos", async () => {
  await as("anon");
  const send = (n, { items = line, phone = "911111111", date = null, code } = {}) =>
    db.query(orderSql, [uuid(n), code || `VD${String(n).padStart(4, "0")}`, "Ana", phone, JSON.stringify(items), date, ""]);
  await assert.rejects(send(10, { items: [] }), /incompleto/);
  await assert.rejects(send(10, { items: Array(21).fill(line[0]) }), /incompleto/);
  await assert.rejects(send(10, { phone: "" }), /incompleto/);
  await assert.rejects(send(10, { phone: "hola" }), /check constraint/);
  await assert.rejects(send(10, { date: "2001-01-01" }), /Fecha/);
  await assert.rejects(send(10, { items: [{ producto: "" }] }), /null value|not-null/);
  for (let n = 20; n < 26; n++) await send(n);
  await assert.rejects(send(26), /Demasiados/);
  await send(27, { phone: "922222222" });
});
