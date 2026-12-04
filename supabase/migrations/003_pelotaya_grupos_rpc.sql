-- PelotaYa 003: grupos privados remotos, sin acceso directo de escritura.
-- Ejecutar después de 002. No modifica jornadas, resultados ni roles.
begin;

alter table public.social_groups add column client_key text;
update public.social_groups set client_key = id::text where client_key is null;
alter table public.social_groups alter column client_key set not null;
alter table public.social_groups add constraint py_social_client_key_length check (char_length(client_key) between 1 and 100);
alter table public.social_groups add constraint py_social_owner_client_key unique (owner_id, client_key);
alter table public.social_group_members add column orden integer not null default 0 check (orden >= 0);

-- Devuelve únicamente los grupos del usuario autenticado, con el formato de la app.
create function public.py_listar_grupos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.client_key, 'nombre', g.nombre,
    'jugadores', coalesce((select jsonb_agg(m.nombre order by m.orden, m.id)
      from public.social_group_members m where m.group_id = g.id and m.activo), '[]'::jsonb)
  ) order by g.creado_en, g.id), '[]'::jsonb)
  from public.social_groups g where g.owner_id = auth.uid();
$$;

-- Crear o actualizar un grupo propio. El arreglo anterior funciona como control
-- optimista: una edición concurrente no puede sobrescribir la lista silenciosamente.
-- No se permite borrar miembros: las jornadas históricas conservan sus referencias.
create function public.py_guardar_grupo(p_key text, p_nombre text, p_jugadores jsonb, p_anteriores jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_group uuid;
  v_actual jsonb;
  v_nombre text;
  v_n integer;
begin
  if v_user is null or not exists (select 1 from public.user_roles where user_id=v_user and role='pelotero') then
    raise exception 'Se requiere una cuenta pelotero autenticada';
  end if;
  if p_key is null or char_length(p_key) not between 1 and 100 or p_nombre is null or char_length(btrim(p_nombre)) not between 1 and 80 then
    raise exception 'Identificador o nombre de grupo inválido';
  end if;
  if p_jugadores is null or jsonb_typeof(p_jugadores) <> 'array' then raise exception 'Lista inválida'; end if;
  v_n := jsonb_array_length(p_jugadores);
  if v_n not between 2 and 100 or exists (
    select 1 from jsonb_array_elements(p_jugadores) x(v)
    where jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') not between 1 and 100 or btrim(v #>> '{}') <> (v #>> '{}')
  ) or (select count(distinct lower(n)) from jsonb_array_elements_text(p_jugadores) x(n)) <> v_n then
    raise exception 'Ingresa entre 2 y 100 nombres únicos y válidos';
  end if;
  -- Serializar incluso dos creaciones simultáneas con la misma clave.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_key, 0));
  select id, nombre into v_group, v_nombre from public.social_groups where owner_id=v_user and client_key=p_key for update;
  if v_group is null then
    if p_anteriores is not null then raise exception 'Grupo no encontrado'; end if;
    insert into public.social_groups(owner_id, client_key, nombre) values(v_user,p_key,btrim(p_nombre)) returning id into v_group;
  else
    select coalesce(jsonb_agg(nombre order by orden,id),'[]'::jsonb) into v_actual
      from public.social_group_members where group_id=v_group and activo;
    if v_actual = p_jugadores and v_nombre = btrim(p_nombre) then return; end if;
    if p_anteriores is null or v_actual is distinct from p_anteriores then
      raise exception 'El grupo cambió en otro dispositivo. Actualiza e inténtalo nuevamente';
    end if;
    if exists(select 1 from jsonb_array_elements_text(v_actual) x(n) where not (p_jugadores ? n)) then
      raise exception 'No se pueden eliminar integrantes en esta versión';
    end if;
    update public.social_groups set nombre=btrim(p_nombre) where id=v_group;
  end if;
  update public.social_group_members m set orden=(x.pos-1)::integer
    from jsonb_array_elements_text(p_jugadores) with ordinality x(n,pos)
    where m.group_id=v_group and m.activo and m.nombre=x.n;
  insert into public.social_group_members(group_id,nombre,orden)
    select v_group,x.n,(x.pos-1)::integer from jsonb_array_elements_text(p_jugadores) with ordinality x(n,pos)
    where not exists(select 1 from public.social_group_members m where m.group_id=v_group and m.activo and m.nombre=x.n);
end;
$$;
revoke all on function public.py_listar_grupos() from public, anon, authenticated;
revoke all on function public.py_guardar_grupo(text,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.py_listar_grupos() to authenticated;
grant execute on function public.py_guardar_grupo(text,text,jsonb,jsonb) to authenticated;
commit;
