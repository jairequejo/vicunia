-- VICUNIA · Materiales nuevos (Hyper PLA, PLA Lite, etc.) y borrado de filamentos
-- Ejecutar una vez en el SQL Editor del proyecto idrcidmbmwndrdjspgpb. Se puede repetir sin problema.
-- No borra ni modifica ningún filamento o producto existente.
begin;

-- 1. El material pasa de una lista fija a un texto corto que se elige o escribe en el panel.
do $$
declare restriccion text;
begin
  for restriccion in
    select c.conname from pg_constraint c
    where c.conrelid = 'public.catalogo_colores'::regclass and c.contype = 'c'
      and c.conkey = array[(select a.attnum from pg_attribute a
        where a.attrelid = c.conrelid and a.attname = 'material')]
  loop
    execute format('alter table public.catalogo_colores drop constraint %I', restriccion);
  end loop;
end $$;
alter table public.catalogo_colores add constraint catalogo_colores_material_check
  check (material = btrim(material) and length(material) between 1 and 40);
comment on column public.catalogo_colores.material is
  'Material del filamento (PLA, Hyper PLA, PLA Lite, PETG...). Los clickers muestran los de la familia PLA.';

-- 2. Solo la cuenta administradora confirmada puede borrar filamentos.
grant delete on public.catalogo_colores to authenticated;
drop policy if exists colores_admin_borrar on public.catalogo_colores;
create policy colores_admin_borrar on public.catalogo_colores for delete
  to authenticated using ((select vicunia_private.is_admin()));

-- 3. Al borrar un filamento, se quita también de los productos que lo ofrecían.
create or replace function vicunia_private.quitar_color_de_productos()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.catalogo_modelos set color_ids = array_remove(color_ids, old.id)
   where old.id = any(color_ids);
  return old;
end $$;
revoke all on function vicunia_private.quitar_color_de_productos() from public, anon, authenticated;
drop trigger if exists quitar_color_de_productos on public.catalogo_colores;
create trigger quitar_color_de_productos after delete on public.catalogo_colores
  for each row execute function vicunia_private.quitar_color_de_productos();

notify pgrst, 'reload schema';
commit;
