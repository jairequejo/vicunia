import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { agregarItem, totalPiezas, normalizarTelefono, whatsappDe, nuevoCodigo, validarContacto, mensajePedido, enlacePublico, filtrarPedidos, contarPedidos, pedidosUrgentes, saldoDe, validarPedido } from "../../landing-nueva/js/pedido-datos.js";

const clicker = { producto: "Clicker", nombre: "Ana", detalle: "3 teclas", url: "http://localhost:8768/clicker?name=Ana", teclas: [["A", "#D42068"], ["x", "red;"]] };

test("un diseño igual suma cantidad y uno distinto agrega otra línea", () => {
  let items = agregarItem(agregarItem([], clicker), { ...clicker, cantidad: 2 });
  assert.equal(items.length, 1); assert.equal(items[0].cantidad, 3); assert.equal(items[0].teclas.length, 1);
  items = agregarItem(items, { ...clicker, nombre: "Luis" });
  assert.equal(items.length, 2); assert.equal(totalPiezas(items), 4);
  assert.equal(agregarItem(items, { producto: " " }), items);
  let full = []; for (let n = 0; n < 25; n++) full = agregarItem(full, { producto: `P${n}` });
  assert.equal(full.length, 20);
});

test("los enlaces apuntan siempre a la web pública", () => {
  assert.equal(enlacePublico(clicker.url), "https://vicuniacax.com/clicker?name=Ana");
  assert.equal(enlacePublico("javascript:alert(1)"), "");
  assert.equal(enlacePublico(""), "");
});

test("acepta celulares peruanos y extranjeros con código", () => {
  for (const value of ["987 654 321", "+51 987654321", "51987654321", "0051 987 654 321"]) assert.equal(normalizarTelefono(value), "987654321", value);
  assert.equal(normalizarTelefono("+56 9 1234 5678"), "+56912345678");
  for (const value of ["", "12345", "887654321", "hola"]) assert.equal(normalizarTelefono(value), "", value);
  assert.equal(whatsappDe("987654321"), "https://wa.me/51987654321");
  assert.equal(whatsappDe("+56912345678", "Hola"), "https://wa.me/56912345678?text=Hola");
  assert.equal(whatsappDe(""), "");
});

test("el contacto se valida por campo", () => {
  assert.deepEqual(Object.keys(validarContacto({ cliente: "A", telefono: "1", fecha: "2020-01-01" }, "2026-12-23").errores), ["cliente", "telefono", "fecha"]);
  assert.ok(validarContacto({ cliente: "Ana", telefono: "987654321", fecha: "" }, "2026-12-23").valido);
});

test("el mensaje lleva todo y se acorta si es muy largo", () => {
  const data = { codigo: nuevoCodigo(), cliente: "Ana", telefono: "987654321", fecha: null, nota: "", items: [{ ...clicker, cantidad: 2, url: enlacePublico(clicker.url) }] };
  assert.match(data.codigo, /^V[A-Z0-9]{5}$/);
  const message = mensajePedido(data);
  assert.match(message, /1\. \*Clicker\* × 2\n   Nombre: Ana\n   3 teclas\n   Ver diseño: https:/);
  assert.ok(!/null|undefined|Nota|Lo necesito/.test(message));
  assert.ok(!mensajePedido({ ...data, items: Array(20).fill({ ...data.items[0], url: `https://vicuniacax.com/${"a".repeat(300)}` }) }).includes("Ver diseño"));
});

test("el panel ordena por entrega, filtra, cuenta y calcula el saldo", () => {
  const rows = [
    { id: 1, codigo: "VAAAA1", cliente: "José", estado: "entregado", fecha_entrega: "2026-12-01", creado: "3" },
    { id: 2, codigo: "VAAAA2", cliente: "Ana", estado: "nuevo", fecha_entrega: null, creado: "2" },
    { id: 3, codigo: "VAAAA3", cliente: "Luis", estado: "confirmado", fecha_entrega: "2026-12-24", creado: "1", items: [{ producto: "Clicker" }] },
  ];
  assert.deepEqual(filtrarPedidos(rows, { estado: "all" }).map((r) => r.id), [3, 2, 1]);
  assert.deepEqual(filtrarPedidos(rows).map((r) => r.id), [3, 2]);
  assert.deepEqual(filtrarPedidos(rows, { estado: "all", query: "jose" }).map((r) => r.id), [1]);
  assert.deepEqual(filtrarPedidos(rows, { query: "clicker" }).map((r) => r.id), [3]);
  assert.deepEqual([contarPedidos(rows).abiertos, contarPedidos(rows).nuevo, contarPedidos(rows).all], [2, 1, 3]);
  assert.deepEqual(pedidosUrgentes(rows, new Date(2026, 11, 23)).map((r) => r.id), [3]);
  assert.equal(saldoDe(50.1, 20), 30.1); assert.equal(saldoDe(null, 0), null);
});

test("un pedido del panel exige cliente, producto y montos coherentes", () => {
  const ok = { cliente: "Ana", telefono: "", estado: "nuevo", items: [clicker], total_pen: 50, adelanto_pen: 20 };
  assert.equal(validarPedido(ok).items[0].cantidad, 1);
  assert.throws(() => validarPedido({ ...ok, cliente: "" }), /cliente/);
  assert.throws(() => validarPedido({ ...ok, telefono: "123" }), /WhatsApp/);
  assert.throws(() => validarPedido({ ...ok, items: [{}] }), /producto/);
  assert.throws(() => validarPedido({ ...ok, adelanto_pen: 60 }), /adelanto/);
});

test("las páginas de venta cargan «Mi pedido» una sola vez", async () => {
  for (const page of ["index", "souvenirs", "clicker", "personalizar", "catalogo"]) {
    const html = await readFile(new URL(`../../landing-nueva/${page}.html`, import.meta.url), "utf8");
    assert.equal((html.match(/pedido\.css\?v=1/g) || []).length, 1, page);
    if (page !== "catalogo") assert.equal((html.match(/js\/pedido\.js\?v=1/g) || []).length, 1, page);
  }
});
