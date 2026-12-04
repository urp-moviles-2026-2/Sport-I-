-- PelotaYa | Integrante 1 | Fase 1
-- Ejecutar una sola vez en SQL Editor de Supabase con permisos de administrador.
-- No modifica actividades_privadas ni las funciones existentes de torneos.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 1 and 100),
  avatar_url text,
  creado_en timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('pelotero', 'organizador')),
  creado_en timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.organizer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre_organizacion text not null check (char_length(btrim(nombre_organizacion)) between 2 and 120),
  telefono text not null check (char_length(btrim(telefono)) between 6 and 30),
  descripcion text not null check (char_length(btrim(descripcion)) between 10 and 1000),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  creado_en timestamptz not null default now()
);
create unique index organizer_requests_una_pendiente
  on public.organizer_requests(user_id) where estado = 'pendiente';

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.organizer_requests enable row level security;

-- Explicit grants: el cliente no puede asignarse roles ni aprobar solicitudes.
revoke all on public.profiles, public.user_roles, public.organizer_requests from anon, authenticated, public;
grant select on public.profiles, public.user_roles, public.organizer_requests to authenticated;
grant update (nombre, avatar_url) on public.profiles to authenticated;
grant insert (user_id, nombre_organizacion, telefono, descripcion) on public.organizer_requests to authenticated;

create policy profiles_lectura on public.profiles for select to authenticated using (true);
create policy profiles_edicion_propia on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy roles_lectura_propia on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));
create policy solicitudes_lectura_propia on public.organizer_requests for select to authenticated
  using (user_id = (select auth.uid()));
create policy solicitudes_creacion_propia on public.organizer_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and estado = 'pendiente'
    and not exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'organizador'));

-- Crear automáticamente el perfil y rol inicial para nuevas cuentas.
create function public.pelotaya_nueva_cuenta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, nombre)
  values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data->>'nombre'), ''), 'Pelotero'), 100))
  on conflict (id) do nothing;
  insert into public.user_roles(user_id, role) values (new.id, 'pelotero')
  on conflict do nothing;
  return new;
end;
$$;
revoke all on function public.pelotaya_nueva_cuenta() from public, anon, authenticated;
create trigger pelotaya_crear_perfil after insert on auth.users
  for each row execute function public.pelotaya_nueva_cuenta();

-- Incorporar las cuentas del LAB-06/07 sin cambiar sus contraseñas ni metadatos.
insert into public.profiles(id, nombre)
select id, left(coalesce(nullif(btrim(raw_user_meta_data->>'nombre'), ''), 'Pelotero'), 100)
from auth.users on conflict (id) do nothing;
insert into public.user_roles(user_id, role)
select id, 'pelotero' from auth.users on conflict do nothing;

-- Función de autorización para los futuros módulos (solo consulta al usuario actual).
create function public.pelotaya_es_organizador() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'organizador');
$$;
revoke all on function public.pelotaya_es_organizador() from public, anon;
grant execute on function public.pelotaya_es_organizador() to authenticated;

commit;

-- Verificación (solo lectura):
select table_name from information_schema.tables
where table_schema = 'public' order by table_name;
select role, count(*) as usuarios from public.user_roles group by role;
