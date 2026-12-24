-- VICUNIA · Pedidos desde la web y el panel
-- Ejecutar una vez en el SQL Editor del proyecto idrcidmbmwndrdjspgpb. Se puede repetir sin problema.
-- No borra ni modifica productos, filamentos ni pedidos existentes.
begin;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^V[A-Z0-9]{5}$'),
  origen text not null default 'panel' check (origen in ('web', 'panel')),
  estado text not null default 'nuevo'
    check (estado in ('nuevo', 'confirmado', 'en_proceso', 'listo', 'entregado', 'cancelado')),
  cliente text not null check (length(btrim(cliente)) between 2 and 80),
  telefono text not null default '' check (telefono ~ '^(\+?[0-9]{6,15})?$'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 20),
  fecha_entrega date,
  nota text not null default '' check (length(nota) <= 600),
  total_pen numeric(10,2) check (total_pen >= 0),
  adelanto_pen numeric(10,2) not null default 0 check (adelanto_pen >= 0),
  nota_interna text not null default '' check (length(nota_interna) <= 600),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index if not exists pedidos_creado_idx on public.pedidos (creado desc);
comment on table public.pedidos is 'Pedidos con datos personales: solo los lee la cuenta administradora.';

-- El público no puede leer ni tocar la tabla. Solo la cuenta administradora confirmada.
alter table public.pedidos enable row level security;
revoke all on public.pedidos from public, anon, authenticated;
grant select, insert, update, delete on public.pedidos to authenticated;
drop policy if exists pedidos_admin on public.pedidos;
create policy pedidos_admin on public.pedidos for all to authenticated
  using ((select vicunia_private.is_admin())) with check ((select vicunia_private.is_admin()));

create or replace function vicunia_private.pedido_actualizado()
returns trigger language plpgsql set search_path = '' as $$
begin new.actualizado := now(); return new; end $$;
drop trigger if exists pedido_actualizado on public.pedidos;
create trigger pedido_actualizado before update on public.pedidos
  for each row execute function vicunia_private.pedido_actualizado();

-- Única puerta para la web: registra un pedido nuevo, limpia los datos, limita abusos y no devuelve nada.
create or replace function public.crear_pedido(
  p_id uuid, p_codigo text, p_cliente text, p_telefono text, p_items jsonb,
  p_fecha date default null, p_nota text default ''
) returns void language plpgsql security definer set search_path = '' as $$
declare limpios jsonb;
begin
  if p_id is null or p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 20 or coalesce(p_telefono, '') = '' then
    raise exception 'Pedido incompleto' using errcode = '22023';
  end if;
  if p_fecha is not null and p_fecha not between current_date - 1 and current_date + 730 then
    raise exception 'Fecha no válida' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vicunia.crear_pedido'));
  -- Reintentar el mismo pedido no lo duplica.
  if exists (select 1 from public.pedidos where id = p_id) then return; end if;
  if (select count(*) from public.pedidos where origen = 'web' and creado > now() - interval '1 hour') >= 60
     or (select count(*) from public.pedidos where origen = 'web' and telefono = p_telefono
         and creado > now() - interval '1 hour') >= 6 then
    raise exception 'Demasiados pedidos seguidos' using errcode = '54000';
  end if;
  select jsonb_agg(jsonb_build_object(
      'producto', left(btrim(coalesce(i ->> 'producto', '')), 160),
      'nombre', left(btrim(coalesce(i ->> 'nombre', '')), 60),
      'detalle', left(btrim(coalesce(i ->> 'detalle', '')), 600),
      'cantidad', case when i ->> 'cantidad' ~ '^[0-9]{1,4}$'
        then greatest((i ->> 'cantidad')::int, 1) else 1 end,
      'url', case when i ->> 'url' ~ '^https://vicuniacax\.com/[^\s<>"]*$' then left(i ->> 'url', 900) else '' end)
      order by n)
    into limpios
    from jsonb_array_elements(p_items) with ordinality as e(i, n)
   where btrim(coalesce(i ->> 'producto', '')) <> '';
  insert into public.pedidos (id, codigo, origen, cliente, telefono, items, fecha_entrega, nota)
  values (p_id, p_codigo, 'web', left(btrim(p_cliente), 80), p_telefono, limpios, p_fecha,
    left(btrim(coalesce(p_nota, '')), 600));
end $$;
revoke all on function public.crear_pedido(uuid, text, text, text, jsonb, date, text) from public;
grant execute on function public.crear_pedido(uuid, text, text, text, jsonb, date, text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
