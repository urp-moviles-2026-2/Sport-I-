-- PelotaYa 005: bandeja remota y fotos de perfil públicas, de subida voluntaria.
-- Ejecutar después de 001-004 (incluida la corrección de 004).
begin;

alter table public.notifications add column if not exists source_key text;
create unique index if not exists py_notifications_source_unique on public.notifications(user_id,source_key);

-- Solo los triggers del servidor pueden generar estas notificaciones.
create or replace function public.py_aviso_solicitud() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if TG_OP = 'UPDATE' then
    if old.estado = new.estado then return new; end if;
  end if;
  insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
  values(new.user_id,'solicitud_organizador','Solicitud de organizador',new.nombre_organizacion || ': ' || new.estado,new.id,'solicitud:' || new.id::text || ':' || new.estado)
  on conflict(user_id,source_key) do nothing;
  return new;
end;
$$;
revoke all on function public.py_aviso_solicitud() from public,anon,authenticated;
drop trigger if exists py_aviso_solicitud on public.organizer_requests;
create trigger py_aviso_solicitud after insert or update of estado on public.organizer_requests
for each row execute function public.py_aviso_solicitud();

create or replace function public.py_aviso_grupo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
  values(new.owner_id,'comunidad','Grupo creado',new.nombre,new.id,'grupo:' || new.id::text)
  on conflict(user_id,source_key) do nothing;
  return new;
end;
$$;
revoke all on function public.py_aviso_grupo() from public,anon,authenticated;
drop trigger if exists py_aviso_grupo on public.social_groups;
create trigger py_aviso_grupo after insert on public.social_groups for each row execute function public.py_aviso_grupo();

create or replace function public.py_jornada_terminada(p jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p->'partidos')='array' then
    jsonb_array_length(p->'partidos')>0 and not exists(
      select 1 from jsonb_array_elements(p->'partidos') x where x->>'estado' is distinct from 'finalizado'
    ) else false end;
$$;
revoke all on function public.py_jornada_terminada(jsonb) from public,anon,authenticated;

create or replace function public.py_aviso_jornada() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from public.social_groups where id=new.group_id;
  if TG_OP='INSERT' then
    insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
    values(v_owner,'comunidad','Jornada creada',new.nombre,new.id,'jornada:' || new.id::text)
    on conflict(user_id,source_key) do nothing;
  end if;
  if public.py_jornada_terminada(new.mobile_snapshot) then
    insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
    values(v_owner,'comunidad','Jornada finalizada',new.nombre || ': votación MVP disponible.',new.id,'fin-jornada:' || new.id::text)
    on conflict(user_id,source_key) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.py_aviso_jornada() from public,anon,authenticated;
drop trigger if exists py_aviso_jornada on public.social_sessions;
create trigger py_aviso_jornada after insert or update of mobile_snapshot on public.social_sessions for each row execute function public.py_aviso_jornada();

-- Reconstruir avisos históricos desde registros reales; no inventar estados previos.
insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key,creado_en)
select user_id,'solicitud_organizador','Solicitud de organizador',nombre_organizacion || ': ' || estado,id,'solicitud:' || id::text || ':' || estado,creado_en
from public.organizer_requests on conflict(user_id,source_key) do nothing;
insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key,creado_en)
select owner_id,'comunidad','Grupo creado',nombre,id,'grupo:' || id::text,creado_en
from public.social_groups on conflict(user_id,source_key) do nothing;
insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key,creado_en)
select g.owner_id,'comunidad','Jornada creada',s.nombre,s.id,'jornada:' || s.id::text,s.creado_en
from public.social_sessions s join public.social_groups g on g.id=s.group_id on conflict(user_id,source_key) do nothing;
insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
select g.owner_id,'comunidad','Jornada finalizada',s.nombre || ': votación MVP disponible.',s.id,'fin-jornada:' || s.id::text
from public.social_sessions s join public.social_groups g on g.id=s.group_id
where public.py_jornada_terminada(s.mobile_snapshot) on conflict(user_id,source_key) do nothing;

-- Bucket público: cualquier persona con el enlace puede ver una foto.
-- Subida limitada a la carpeta del usuario autenticado y a JPEG de 2 MiB.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('pelotaya-avatars','pelotaya-avatars',true,2097152,array['image/jpeg'])
on conflict(id) do update set public=true,file_size_limit=2097152,allowed_mime_types=array['image/jpeg'];
drop policy if exists py_avatar_insert on storage.objects;
create policy py_avatar_insert on storage.objects for insert to authenticated
with check(bucket_id='pelotaya-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text and storage.extension(name)='jpg' and array_length(storage.foldername(name),1)=1);
drop policy if exists py_avatar_select on storage.objects;
create policy py_avatar_select on storage.objects for select to authenticated
using(bucket_id='pelotaya-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists py_avatar_delete on storage.objects;
create policy py_avatar_delete on storage.objects for delete to authenticated
using(bucket_id='pelotaya-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
