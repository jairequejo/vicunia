-- VICUNIA · Filamentos, marca y stock interno del taller
-- Ejecutar una sola vez en el SQL Editor del proyecto idrcidmbmwndrdjspgpb.
-- Añade a public.catalogo_colores: material, marca, stock y stock_nota.
-- No modifica productos, precios, disponibilidad pública ni políticas RLS.
begin;

alter table public.catalogo_colores
  add column if not exists material text not null default 'PLA'
    check (material in ('PLA','PETG','ABS','TPU','OTRO')),
  add column if not exists marca text not null default ''
    check (length(btrim(marca)) <= 60),
  add column if not exists stock text not null default 'por_confirmar'
    check (stock in ('en_stock','bajo','agotado','por_confirmar')),
  add column if not exists stock_nota text not null default ''
    check (length(btrim(stock_nota)) <= 200);

comment on column public.catalogo_colores.material is
  'Material del filamento (PLA, PETG, ABS, TPU, OTRO). Los clickers solo muestran colores PLA.';
comment on column public.catalogo_colores.marca is
  'Marca del filamento. Control interno del taller; no se muestra al cliente.';
comment on column public.catalogo_colores.stock is
  'Stock interno del taller: en_stock, bajo, agotado, por_confirmar. No se muestra al cliente.';
comment on column public.catalogo_colores.stock_nota is
  'Nota interna sobre el rollo o lote. No se muestra al cliente.';

-- Los colores existentes quedan en PLA y stock por confirmar.
update public.catalogo_colores
   set material = 'PLA'
 where material is null or btrim(material) = '';

notify pgrst, 'reload schema';
commit;

-- Comprobación opcional:
-- select id, nombre, material, marca, stock, disponibilidad, activo
-- from public.catalogo_colores order by orden, id;
