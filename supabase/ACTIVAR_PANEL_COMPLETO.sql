-- VICUNIA: ejecutar en el SQL Editor de idrcidmbmwndrdjspgpb.
-- El correo autorizado debe confirmar su correo mediante Supabase Auth.
begin;

create schema if not exists vicunia_private;
revoke all on schema vicunia_private from public, anon;
grant usage on schema vicunia_private to authenticated;
create table if not exists vicunia_private.admin_emails (
  email text primary key check (email = lower(email))
);
alter table vicunia_private.admin_emails enable row level security;
revoke all on vicunia_private.admin_emails from public, anon, authenticated;
insert into vicunia_private.admin_emails(email) values ('vicuniacax@gmail.com')
on conflict (email) do nothing;

-- Consulta solo la identidad verificada que está realizando la petición.
-- No usa datos de autorización editables por el usuario ni se expone por REST.
create or replace function vicunia_private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from auth.users u
    join vicunia_private.admin_emails a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
revoke all on function vicunia_private.is_admin() from public, anon;
grant execute on function vicunia_private.is_admin() to authenticated;

create or replace function public.vicunia_admin_status()
returns boolean language sql stable security invoker set search_path = '' as $$
  select vicunia_private.is_admin();
$$;
revoke all on function public.vicunia_admin_status() from public, anon;
grant execute on function public.vicunia_admin_status() to authenticated;

alter table public.catalogo_modelos
  add column if not exists precio_pen numeric(10,2) check (precio_pen >= 0),
  add column if not exists precio_desde boolean not null default false,
  add column if not exists color_ids text[] not null default '{}',
  add column if not exists emoji text not null default '🎁';
alter table public.catalogo_modelos enable row level security;
revoke all on public.catalogo_modelos from public, anon, authenticated;
grant select on public.catalogo_modelos to anon, authenticated;
grant insert, update on public.catalogo_modelos to authenticated;

drop policy if exists catalogo_admin_lectura on public.catalogo_modelos;
create policy catalogo_admin_lectura on public.catalogo_modelos for select
  to authenticated using ((select vicunia_private.is_admin()));
drop policy if exists catalogo_admin_insertar on public.catalogo_modelos;
create policy catalogo_admin_insertar on public.catalogo_modelos for insert
  to authenticated with check ((select vicunia_private.is_admin()));
drop policy if exists catalogo_admin_actualizar on public.catalogo_modelos;
create policy catalogo_admin_actualizar on public.catalogo_modelos for update
  to authenticated using ((select vicunia_private.is_admin()))
  with check ((select vicunia_private.is_admin()));

create table if not exists public.catalogo_colores (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,89}$'),
  nombre text not null check (length(btrim(nombre)) between 1 and 100),
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  emoji text not null default '🎨' check (length(emoji) between 1 and 16),
  acabado text not null default 'mate' check (acabado in ('mate','seda')),
  disponibilidad text not null default 'por_confirmar'
    check (disponibilidad in ('disponible','por_confirmar','agotado')),
  en_base boolean not null default false,
  activo boolean not null default true,
  orden integer not null default 0 check (orden >= 0)
);
alter table public.catalogo_colores enable row level security;
revoke all on public.catalogo_colores from public, anon, authenticated;
grant select on public.catalogo_colores to anon, authenticated;
grant insert, update on public.catalogo_colores to authenticated;

drop policy if exists colores_publicos on public.catalogo_colores;
create policy colores_publicos on public.catalogo_colores for select
  to anon, authenticated using (activo);
drop policy if exists colores_admin_lectura on public.catalogo_colores;
create policy colores_admin_lectura on public.catalogo_colores for select
  to authenticated using ((select vicunia_private.is_admin()));
drop policy if exists colores_admin_insertar on public.catalogo_colores;
create policy colores_admin_insertar on public.catalogo_colores for insert
  to authenticated with check ((select vicunia_private.is_admin()));
drop policy if exists colores_admin_actualizar on public.catalogo_colores;
create policy colores_admin_actualizar on public.catalogo_colores for update
  to authenticated using ((select vicunia_private.is_admin()))
  with check ((select vicunia_private.is_admin()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('vicunia-catalogo', 'vicunia-catalogo', true, 5242880,
  array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists vicunia_imagenes_admin_lectura on storage.objects;
create policy vicunia_imagenes_admin_lectura on storage.objects for select
  to authenticated using (bucket_id = 'vicunia-catalogo' and (select vicunia_private.is_admin()));
drop policy if exists vicunia_imagenes_admin_subir on storage.objects;
create policy vicunia_imagenes_admin_subir on storage.objects for insert
  to authenticated with check (bucket_id = 'vicunia-catalogo'
    and name like 'productos/%' and (select vicunia_private.is_admin()));


-- Colores de la carta existente. La disponibilidad física empieza por confirmar.
insert into public.catalogo_colores(id,nombre,hex,emoji,acabado,disponibilidad,en_base,activo,orden)
select id,nombre,hex,emoji,acabado,disponibilidad,en_base,activo,orden
from jsonb_to_recordset($colores_vicunia$
[
  {
    "id": "blanco",
    "nombre": "Blanco",
    "hex": "#F3F0E9",
    "emoji": "⚪",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": true,
    "activo": true,
    "orden": 0
  },
  {
    "id": "crema",
    "nombre": "Crema / Marfil",
    "hex": "#EFE6CC",
    "emoji": "🤍",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 1
  },
  {
    "id": "rosa-pastel",
    "nombre": "Rosa pastel",
    "hex": "#EEB5C4",
    "emoji": "🩷",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 2
  },
  {
    "id": "fucsia",
    "nombre": "Fucsia",
    "hex": "#F04692",
    "emoji": "🌺",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 3
  },
  {
    "id": "rojo",
    "nombre": "Rojo vibrante",
    "hex": "#EC4138",
    "emoji": "🔴",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 4
  },
  {
    "id": "naranja",
    "nombre": "Naranja brillante",
    "hex": "#F88E2B",
    "emoji": "🟠",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 5
  },
  {
    "id": "amarillo-girasol",
    "nombre": "Amarillo girasol",
    "hex": "#F2C91D",
    "emoji": "🟡",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 6
  },
  {
    "id": "amarillo-limon",
    "nombre": "Amarillo limón",
    "hex": "#F7E308",
    "emoji": "🍋",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 7
  },
  {
    "id": "verde-bosque",
    "nombre": "Verde bosque",
    "hex": "#1E6B3A",
    "emoji": "🌲",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 8
  },
  {
    "id": "verde",
    "nombre": "Verde esmeralda",
    "hex": "#0EB55B",
    "emoji": "🟢",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 9
  },
  {
    "id": "turquesa",
    "nombre": "Verde turquesa",
    "hex": "#00C19A",
    "emoji": "💎",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 10
  },
  {
    "id": "celeste",
    "nombre": "Celeste pastel",
    "hex": "#80C2F7",
    "emoji": "🩵",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 11
  },
  {
    "id": "azul",
    "nombre": "Azul vibrante",
    "hex": "#0E77E8",
    "emoji": "🔵",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 12
  },
  {
    "id": "lila",
    "nombre": "Lila / Lavanda",
    "hex": "#BC7BE2",
    "emoji": "💜",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 13
  },
  {
    "id": "violeta",
    "nombre": "Violeta vibrante",
    "hex": "#6C3ED6",
    "emoji": "🟣",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 14
  },
  {
    "id": "terracota",
    "nombre": "Terracota",
    "hex": "#A6562E",
    "emoji": "🤎",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": false,
    "activo": true,
    "orden": 15
  },
  {
    "id": "negro",
    "nombre": "Negro",
    "hex": "#1B1B1A",
    "emoji": "⚫",
    "acabado": "mate",
    "disponibilidad": "por_confirmar",
    "en_base": true,
    "activo": true,
    "orden": 16
  }
]
$colores_vicunia$::jsonb) as c(id text,nombre text,hex text,emoji text,acabado text,disponibilidad text,en_base boolean,activo boolean,orden integer)
on conflict(id) do nothing;
-- Asigna la carta inicial a los productos que ya usan los personalizadores.
update public.catalogo_modelos set color_ids=(select array_agg(id order by orden,id) from public.catalogo_colores where activo)
where piece in ('clicker','llavero','lapiz','esfera') and cardinality(color_ids)=0;
update public.catalogo_modelos set emoji=case piece
  when 'clicker' then '⌨️' when 'llavero' then '🔑' when 'lapiz' then '✏️'
  when 'esfera' then '🎄' when 'figura' then '🧸' when 'recuerdo' then '🎉'
  when 'empresa' then '🏷️' else '🎁' end
where emoji='🎁';

notify pgrst, 'reload schema';
commit;

-- La identidad de administración permanece en el esquema privado.
select relname, relrowsecurity from pg_class
where oid in ('public.catalogo_modelos'::regclass, 'public.catalogo_colores'::regclass);
