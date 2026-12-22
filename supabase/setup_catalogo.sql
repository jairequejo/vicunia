-- VICUNIA: ejecutar una vez en SQL Editor del proyecto idrcidmbmwndrdjspgpb.
-- Catálogo público; administración desde el panel con su cuenta de propietario.
-- Incluye los siete productos del catálogo existente. Las fotos pendientes
-- conservan imagen NULL. No publica archivos de fabricación ni inventa precios.
begin;

create table if not exists public.catalogo_modelos (
  id text primary key check (length(btrim(id)) > 0),
  nombre text not null check (length(btrim(nombre)) > 0),
  categoria text not null check (length(btrim(categoria)) > 0),
  linea text,
  familia text,
  piece text,
  imagen text,
  imagen_referencia text,
  width integer check (width > 0),
  height integer check (height > 0),
  personalizable text,
  tiempo_aprox text,
  descripcion text,
  icono text,
  modelo_3d_url text,
  orden integer not null default 0,
  publicado boolean not null default false
);

alter table public.catalogo_modelos enable row level security;
revoke all on table public.catalogo_modelos from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.catalogo_modelos to anon, authenticated;

do $policy$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'catalogo_modelos'
      and policyname = 'catalogo_publicado_lectura'
  ) then
    create policy catalogo_publicado_lectura
      on public.catalogo_modelos for select
      to anon, authenticated using (publicado = true);
  end if;
end
$policy$;

-- Repetir este script no sobrescribe los productos ya administrados en el panel.
insert into public.catalogo_modelos (
  id, nombre, categoria, linea, familia, piece, imagen, imagen_referencia,
  width, height, personalizable, tiempo_aprox, descripcion, icono, orden, publicado
)
select id, nombre, categoria, linea, familia, piece, imagen, imagen_referencia,
  width, height, personalizable, tiempo_aprox, descripcion, icono, orden, publicado
from jsonb_to_recordset($vicunia_seed$
[
  {
    "id": "mascota-dorada-real",
    "nombre": "Figura de tu mascota",
    "categoria": "Mascotas y Regalos",
    "linea": "Vicunia Personas",
    "familia": "Regalos personalizados",
    "piece": "funko",
    "imagen": "assets/fotos/mini-orange.webp",
    "imagen_referencia": "assets/fotos/real-golden.webp",
    "width": 1100,
    "height": 1467,
    "personalizable": "Desde tu foto real, con su nombre opcional",
    "tiempo_aprox": "Vista previa antes de fabricar",
    "descripcion": "Convertimos la foto de tu mascota en una figura decorativa con sus rasgos y colores.",
    "icono": null,
    "orden": 0,
    "publicado": true
  },
  {
    "id": "mascota-bicolor-real",
    "nombre": "Retrato de mascota bicolor",
    "categoria": "Mascotas y Regalos",
    "linea": "Vicunia Personas",
    "familia": "Regalos personalizados",
    "piece": "funko",
    "imagen": "assets/fotos/mini-blackwhite.webp",
    "imagen_referencia": "assets/fotos/real-blackwhite.webp",
    "width": 960,
    "height": 1280,
    "personalizable": "Captura sus manchas, orejas y expresión",
    "tiempo_aprox": "Regalo especial o recuerdo",
    "descripcion": "Figura de escritorio creada a partir de la foto real de tu compañero peludo.",
    "icono": null,
    "orden": 1,
    "publicado": true
  },
  {
    "id": "mascota-mini-estilizada",
    "nombre": "Miniatura de mascota",
    "categoria": "Mascotas y Regalos",
    "linea": "Vicunia Personas",
    "familia": "Regalos personalizados",
    "piece": "funko",
    "imagen": "assets/fotos/mini-yellow.webp",
    "imagen_referencia": null,
    "width": 1100,
    "height": 1467,
    "personalizable": "Ideal para escritorio o regalo especial",
    "tiempo_aprox": "Tamaño compacto para exhibir",
    "descripcion": "Versión tierna y compacta con sus colores y su nombre en la base.",
    "icono": null,
    "orden": 2,
    "publicado": true
  },
  {
    "id": "recuerdos-comunion-bautizo",
    "nombre": "Recuerdos para comunión y bautizo",
    "categoria": "Eventos y Primera Comunión",
    "linea": "Vicunia Personas",
    "familia": "Recuerdos para eventos",
    "piece": "recuerdo",
    "imagen": null,
    "imagen_referencia": null,
    "width": null,
    "height": null,
    "personalizable": "Con nombre, fecha y colores de tu evento",
    "tiempo_aprox": "Desde 12, 25, 50 o más unidades",
    "descripcion": "Recuerdos listos para entregar en bautizos, comuniones, confirmaciones y cumpleaños.",
    "icono": "sparkles",
    "orden": 3,
    "publicado": true
  },
  {
    "id": "clickers-nombre-regalo",
    "nombre": "Llavero clicker con tu nombre",
    "categoria": "Llaveros y Clickers",
    "linea": "Vicunia Personas",
    "familia": "Llaveros personalizados por lote",
    "piece": "clicker",
    "imagen": null,
    "imagen_referencia": null,
    "width": null,
    "height": null,
    "personalizable": "Presiona cada letra, elige colores y pruébalo",
    "tiempo_aprox": "1 unidad o para todo tu grupo",
    "descripcion": "Llavero antiestrés con teclas que hacen clic real, listo para llaves o mochila.",
    "icono": "layers",
    "orden": 4,
    "publicado": true
  },
  {
    "id": "llaveros-lote-personalizados",
    "nombre": "Llaveros con nombre o logo",
    "categoria": "Llaveros y Clickers",
    "linea": "Personas y Empresas",
    "familia": "Llaveros personalizados por lote",
    "piece": "llavero",
    "imagen": null,
    "imagen_referencia": null,
    "width": null,
    "height": null,
    "personalizable": "Para cumpleaños, colegios o campañas",
    "tiempo_aprox": "12, 25, 50 o más unidades",
    "descripcion": "Llaveros con nombre individual o el logo de tu marca, listos para regalar.",
    "icono": "key-round",
    "orden": 5,
    "publicado": true
  },
  {
    "id": "senaletica-displays-empresas",
    "nombre": "Letreros y placas para negocios",
    "categoria": "Empresas",
    "linea": "Vicunia Empresas",
    "familia": "Señalética decorativa",
    "piece": "senaletica",
    "imagen": null,
    "imagen_referencia": null,
    "width": null,
    "height": null,
    "personalizable": "Horarios, puertas o tu logo en mostrador",
    "tiempo_aprox": "Para negocios, oficinas o eventos",
    "descripcion": "Horarios, placas de puerta y displays con la identidad visual de tu negocio.",
    "icono": "store",
    "orden": 6,
    "publicado": true
  }
]
$vicunia_seed$::jsonb) as seed(
  id text, nombre text, categoria text, linea text, familia text, piece text,
  imagen text, imagen_referencia text, width integer, height integer,
  personalizable text, tiempo_aprox text, descripcion text, icono text,
  orden integer, publicado boolean
)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
commit;

-- Verificación: devuelve los productos y confirma las restricciones de escritura.
select id, nombre, publicado from public.catalogo_modelos order by orden, id;
select relrowsecurity as rls_activo
from pg_class where oid = 'public.catalogo_modelos'::regclass;
select
  has_table_privilege('anon', 'public.catalogo_modelos', 'SELECT') as lectura_publica,
  has_table_privilege('anon', 'public.catalogo_modelos', 'INSERT') as insercion_publica,
  has_table_privilege('anon', 'public.catalogo_modelos', 'UPDATE') as edicion_publica,
  has_table_privilege('anon', 'public.catalogo_modelos', 'DELETE') as borrado_publico;
