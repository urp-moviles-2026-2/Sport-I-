-- Ejecutar en SQL Editor. Los administradores se asignan en app_metadata, nunca en user_metadata.
create table if not exists public.torneos (
 id uuid primary key default gen_random_uuid(), propietario uuid not null default auth.uid(),
 nombre text not null check(length(trim(nombre)) between 3 and 100), zona text not null check(length(trim(zona)) between 2 and 100),
 fecha date not null, publicado boolean not null default false, equipos jsonb not null default '[]', partidos jsonb not null default '[]'
);
alter table public.torneos enable row level security;
revoke all on public.torneos from anon, authenticated;
grant select on public.torneos to authenticated;
drop policy if exists torneo_lectura on public.torneos;
create policy torneo_lectura on public.torneos for select to authenticated using (publicado or propietario=auth.uid());
create or replace function public.es_admin_torneo() returns boolean language sql stable set search_path='' as $$ select coalesce(auth.jwt()->'app_metadata'->>'rol'='admin',false) $$;
create or replace function public.operar_torneo(accion text, torneo uuid, datos jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare t public.torneos; e jsonb; p jsonb; a jsonb; b jsonb; ganador text; idx int; n int; ronda int; lista jsonb; i int; evento jsonb; jugador jsonb; goles_a int; goles_b int; jugador_id uuid; jugador_nombre text; entrada text;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 if accion='crear' then
  if not public.es_admin_torneo() then raise exception 'Solo administradores'; end if;
  insert into public.torneos(nombre,zona,fecha) values(trim(datos->>'nombre'),trim(datos->>'zona'),(datos->>'fecha')::date) returning id into torneo; return torneo;
 end if;
 select * into t from public.torneos where id=torneo for update;
 if not found then raise exception 'Torneo no encontrado'; end if;
 if accion='inscribir' then
  if not t.publicado or jsonb_array_length(t.partidos)>0 then raise exception 'Inscripciones cerradas'; end if;
  if jsonb_array_length(t.equipos)>=8 then raise exception 'Cupos agotados'; end if;
  if exists(select 1 from jsonb_array_elements(t.equipos) x where exists(select 1 from jsonb_array_elements(x->'jugadores') j where j->>'id'=auth.uid()::text) or lower(x->>'nombre')=lower(trim(datos->>'nombre'))) then raise exception 'Equipo o capitán ya inscrito'; end if;
  if length(trim(coalesce(datos->>'nombre',''))) not between 2 and 80 or jsonb_typeof(datos->'jugadores') is distinct from 'array' then raise exception 'Equipo inválido'; end if;
  if jsonb_array_length(datos->'jugadores') not between 1 and 15 then raise exception 'Registra de 1 a 15 jugadores'; end if;
  lista := jsonb_build_array(jsonb_build_object('id',auth.uid()::text,'nombre',coalesce(auth.jwt()->'user_metadata'->>'nombre','Capitán')));
  for jugador in select value from jsonb_array_elements(datos->'jugadores') loop
   if length(trim(jugador #>> '{}')) not between 2 and 80 then raise exception 'Nombre de jugador inválido'; end if;
   entrada := trim(jugador #>> '{}'); jugador_id := null; jugador_nombre := entrada;
   if position('@' in entrada)>0 then
    select u.id,coalesce(u.raw_user_meta_data->>'nombre','Jugador') into jugador_id,jugador_nombre from auth.users u where lower(u.email)=lower(entrada) and u.email_confirmed_at is not null;
    if jugador_id is null then raise exception 'Un compañero no tiene una cuenta confirmada'; end if;
   end if;
   if jugador_id is not null and (exists(select 1 from jsonb_array_elements(lista) j where j->>'id'=jugador_id::text) or exists(select 1 from jsonb_array_elements(t.equipos) x cross join lateral jsonb_array_elements(x->'jugadores') j where j->>'id'=jugador_id::text)) then raise exception 'Jugador ya inscrito'; end if;
   lista := lista || jsonb_build_array(jsonb_build_object('id',coalesce(jugador_id,gen_random_uuid())::text,'nombre',jugador_nombre));
  end loop;
  update public.torneos set equipos=equipos || jsonb_build_array(jsonb_build_object('id',gen_random_uuid()::text,'nombre',trim(datos->>'nombre'),'capitan',auth.uid(),'jugadores',lista)) where id=torneo; return torneo;
 end if;
 if not public.es_admin_torneo() or t.propietario<>auth.uid() then raise exception 'No autorizado'; end if;
 if accion='publicar' then update public.torneos set publicado=true where id=torneo;
 elsif accion='llaves' then
  n:=jsonb_array_length(t.equipos); if not t.publicado or n not in (2,4,8) or jsonb_array_length(t.partidos)>0 then raise exception 'Se requieren 2, 4 u 8 equipos y un torneo publicado sin llaves'; end if;
  lista:='[]'; ronda:=1;
  while n>1 loop
   for i in 0..(n/2-1) loop
    lista:=lista || jsonb_build_array(jsonb_build_object('id',ronda||'-'||i,'ronda',ronda,'pos',i,'a',case when ronda=1 then t.equipos->(i*2)->>'id' end,'b',case when ronda=1 then t.equipos->(i*2+1)->>'id' end,'marcador',null,'eventos','[]'::jsonb));
   end loop; n:=n/2; ronda:=ronda+1;
  end loop;
  update public.torneos set partidos=lista where id=torneo;
 elsif accion='resultado' then
  select (ordinality-1)::int,value into idx,p from jsonb_array_elements(t.partidos) with ordinality where value->>'id'=datos->>'partido';
  if p is null or p->>'a' is null or p->>'b' is null or p->>'marcador' is not null then raise exception 'Partido no disponible o ya finalizado'; end if;
  select value into a from jsonb_array_elements(t.equipos) where value->>'id'=p->>'a';
  select value into b from jsonb_array_elements(t.equipos) where value->>'id'=p->>'b';
  goles_a:=0; goles_b:=0;
  if jsonb_typeof(datos->'eventos') is distinct from 'array' then raise exception 'Eventos inválidos'; end if;
  for evento in select value from jsonb_array_elements(datos->'eventos') loop
   if evento->>'tipo' not in ('gol','amarilla','roja') or evento->>'tipo' is null then raise exception 'Evento inválido'; end if;
   if exists(select 1 from jsonb_array_elements(a->'jugadores') j where j->>'id'=evento->>'jugador') then if evento->>'tipo'='gol' then goles_a:=goles_a+1; end if;
   elsif exists(select 1 from jsonb_array_elements(b->'jugadores') j where j->>'id'=evento->>'jugador') then if evento->>'tipo'='gol' then goles_b:=goles_b+1; end if;
   else raise exception 'Jugador inválido'; end if;
  end loop;
  if goles_a=goles_b then raise exception 'Eliminación directa: registra un ganador sin empate'; end if;
  ganador:=case when goles_a>goles_b then p->>'a' else p->>'b' end;
  lista:=jsonb_set(t.partidos,array[idx::text],p || jsonb_build_object('marcador',jsonb_build_array(goles_a,goles_b),'eventos',datos->'eventos','ganador',ganador));
  select (ordinality-1)::int into i from jsonb_array_elements(lista) with ordinality where value->>'id'=((p->>'ronda')::int+1)||'-'||((p->>'pos')::int/2);
  if i is not null then lista:=jsonb_set(lista,array[i::text,case when (p->>'pos')::int%2=0 then 'a' else 'b' end],to_jsonb(ganador)); end if;
  update public.torneos set partidos=lista where id=torneo;
 else raise exception 'Acción desconocida'; end if;
 return torneo;
end $$;
revoke all on function public.operar_torneo(text,uuid,jsonb) from public;
grant execute on function public.operar_torneo(text,uuid,jsonb) to authenticated;
-- Asignar admin manualmente: update auth.users set raw_app_meta_data=raw_app_meta_data || '{"rol":"admin"}'::jsonb where email='CORREO_ADMIN';
