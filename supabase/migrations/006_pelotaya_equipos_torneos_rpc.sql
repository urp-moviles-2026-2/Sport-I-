-- PelotaYa 006: operaciones centrales de equipos, torneos e inscripciones.
-- Ejecutar después de 001–005. No activa todavía los repositorios remotos.
begin;
create or replace function public.py_es_organizador()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.user_roles where user_id=auth.uid() and role='organizador');
$$;
create or replace function public.py_crear_equipo(p_nombre text,p_modalidad integer,p_escudo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid:=auth.uid(); j uuid; e uuid;
begin
 if u is null then raise exception 'Inicia sesión'; end if;
 if p_nombre is null or char_length(btrim(p_nombre)) not between 3 and 50 or p_modalidad is null or p_modalidad not in (5,7) then raise exception 'Equipo inválido'; end if;
 insert into public.players(user_id,nombre,avatar_url,vinculado_en)
 select id,nombre,avatar_url,now() from public.profiles where id=u on conflict(user_id) do nothing;
 select id into j from public.players where user_id=u;
 if j is null then raise exception 'Perfil inexistente'; end if;
 insert into public.teams(nombre,modalidad,escudo_url,capitan_id) values(btrim(p_nombre),p_modalidad,p_escudo,u) returning id into e;
 insert into public.team_members(team_id,player_id,dorsal) values(e,j,1);
 return e;
end; $$;
create or replace function public.py_agregar_invitado(p_equipo uuid,p_nombre text,p_dorsal integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare j uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.teams where id=p_equipo and capitan_id=auth.uid()) then raise exception 'Solo el capitán'; end if;
 if p_nombre is null or char_length(btrim(p_nombre)) not between 2 and 60 or p_dorsal is null or p_dorsal not between 1 and 99 then raise exception 'Jugador inválido'; end if;
 insert into public.players(nombre) values(btrim(p_nombre)) returning id into j;
 insert into public.team_members(team_id,player_id,dorsal) values(p_equipo,j,p_dorsal);
 return j;
end; $$;
create or replace function public.py_crear_torneo(p_datos jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
 if auth.uid() is null or not public.py_es_organizador() then raise exception 'Solo organizador autorizado'; end if;
 if p_datos->>'reglaDesempate' is distinct from 'penales' then raise exception 'Solo se admite desempate por penales'; end if;
 if (p_datos->>'cierreInscripciones')::timestamptz <= now() then raise exception 'El cierre debe ser futuro'; end if;
 insert into public.official_tournaments(organizador_id,nombre,descripcion,imagen_url,modalidad,max_equipos,max_suplentes,duracion_minutos,regla_desempate,distrito,direccion,latitud,longitud,precio_inscripcion,premio,reglamento,fecha_inicio,cierre_inscripciones)
 values(auth.uid(),btrim(p_datos->>'nombre'),coalesce(p_datos->>'descripcion',''),p_datos->>'imagenUrl',(p_datos->>'modalidad')::smallint,(p_datos->>'maxEquipos')::smallint,(p_datos->>'maxSuplentes')::integer,(p_datos->>'duracionMinutos')::integer,'penales',btrim(p_datos->>'distrito'),btrim(p_datos->>'direccion'),(p_datos->>'latitud')::double precision,(p_datos->>'longitud')::double precision,(p_datos->>'precioInscripcion')::numeric,coalesce(p_datos->>'premio',''),coalesce(p_datos->>'reglamento',''),(p_datos->>'fechaInicio')::timestamptz,(p_datos->>'cierreInscripciones')::timestamptz) returning id into t;
 return t;
end; $$;
create or replace function public.py_estado_inscripciones(p_torneo uuid,p_estado text)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.official_tournaments%rowtype;
begin
 select * into t from public.official_tournaments where id=p_torneo for update;
 if not found or auth.uid() is null or t.organizador_id<>auth.uid() or not public.py_es_organizador() then raise exception 'Sin permiso'; end if;
 if p_estado='inscripciones_abiertas' and t.estado='borrador' and t.cierre_inscripciones>now() then null;
 elsif p_estado='inscripciones_cerradas' and t.estado='inscripciones_abiertas' then null;
 else raise exception 'Transición inválida'; end if;
 update public.official_tournaments set estado=p_estado where id=p_torneo;
end; $$;
create or replace function public.py_inscribir_equipo(p_torneo uuid,p_equipo uuid,p_jugadores jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.official_tournaments%rowtype; e public.teams%rowtype; r uuid; n integer; titulares integer;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 select * into t from public.official_tournaments where id=p_torneo for update;
 if not found or t.estado<>'inscripciones_abiertas' or t.cierre_inscripciones<=now() then raise exception 'Inscripciones cerradas'; end if;
 select * into e from public.teams where id=p_equipo for update;
 if not found or e.capitan_id<>auth.uid() or e.modalidad<>t.modalidad then raise exception 'Equipo incompatible o sin permiso'; end if;
 if (select count(*) from public.tournament_registrations where tournament_id=p_torneo and estado='aprobada')>=t.max_equipos then raise exception 'Sin cupos'; end if;
 if jsonb_typeof(p_jugadores) is distinct from 'array' then raise exception 'Plantilla inválida'; end if;
 n:=jsonb_array_length(p_jugadores);
 select count(*) into titulares from jsonb_array_elements(p_jugadores) x where x->'esTitular'='true'::jsonb;
 if titulares<>t.modalidad or n-titulares>t.max_suplentes or exists(select 1 from jsonb_array_elements(p_jugadores) x where jsonb_typeof(x->'esTitular') is distinct from 'boolean') then raise exception 'Cantidad de titulares o suplentes inválida'; end if;
 if (select count(distinct x->>'playerId') from jsonb_array_elements(p_jugadores) x)<>n then raise exception 'Jugadores duplicados'; end if;
 if (select count(*) from jsonb_array_elements(p_jugadores) x join public.team_members m on m.player_id=(x->>'playerId')::uuid and m.team_id=p_equipo and m.activo)<>n then raise exception 'Jugador fuera de plantilla'; end if;
 if exists(select 1 from public.tournament_players tp join public.tournament_registrations tr on tr.id=tp.registration_id join public.players j on j.user_id=tp.user_id join jsonb_array_elements(p_jugadores) x on j.id=(x->>'playerId')::uuid where tr.tournament_id=p_torneo and tr.estado in ('pendiente','aprobada') and tr.team_id<>p_equipo) then raise exception 'Jugador inscrito en otro equipo'; end if;
 insert into public.tournament_registrations(tournament_id,team_id,capitan_id,nombre_equipo,escudo_url,modalidad) values(p_torneo,p_equipo,auth.uid(),e.nombre,e.escudo_url,e.modalidad) returning id into r;
 insert into public.tournament_players(registration_id,player_id,user_id,nombre,dorsal,es_titular)
 select r,j.id,j.user_id,j.nombre,m.dorsal,(x->>'esTitular')::boolean from jsonb_array_elements(p_jugadores) x join public.team_members m on m.player_id=(x->>'playerId')::uuid and m.team_id=p_equipo and m.activo join public.players j on j.id=m.player_id;
 return r;
end; $$;
create or replace function public.py_resolver_inscripcion(p_inscripcion uuid,p_aprobar boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.tournament_registrations%rowtype; t public.official_tournaments%rowtype; nuevo text;
begin
 if p_aprobar is null or auth.uid() is null or not public.py_es_organizador() then raise exception 'Sin permiso'; end if;
 select * into r from public.tournament_registrations where id=p_inscripcion;
 if not found then raise exception 'Inscripción inexistente'; end if;
 select * into t from public.official_tournaments where id=r.tournament_id for update;
 select * into r from public.tournament_registrations where id=p_inscripcion for update;
 if t.organizador_id<>auth.uid() or t.estado not in ('inscripciones_abiertas','inscripciones_cerradas') or r.estado<>'pendiente' then raise exception 'Operación no permitida'; end if;
 if p_aprobar then
  if (select count(*) from public.tournament_registrations where tournament_id=t.id and estado='aprobada')>=t.max_equipos then raise exception 'Sin cupos'; end if;
  if exists(select 1 from public.tournament_players a join public.tournament_players b on a.user_id=b.user_id join public.tournament_registrations rb on rb.id=b.registration_id where a.registration_id=r.id and rb.tournament_id=t.id and rb.estado='aprobada' and rb.id<>r.id) then raise exception 'Jugador aprobado en otro equipo'; end if;
 end if;
 nuevo:=case when p_aprobar then 'aprobada' else 'rechazada' end;
 update public.tournament_registrations set estado=nuevo where id=r.id;
 insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id) values(r.capitan_id,'inscripcion_'||nuevo,'Inscripción '||nuevo,t.nombre,r.id);
end; $$;
-- Solo usuarios autenticados pueden invocar las operaciones.
revoke all on function public.py_es_organizador() from public,anon,authenticated;
revoke all on function public.py_crear_equipo(text,integer,text) from public,anon,authenticated;
revoke all on function public.py_agregar_invitado(uuid,text,integer) from public,anon,authenticated;
revoke all on function public.py_crear_torneo(jsonb) from public,anon,authenticated;
revoke all on function public.py_estado_inscripciones(uuid,text) from public,anon,authenticated;
revoke all on function public.py_inscribir_equipo(uuid,uuid,jsonb) from public,anon,authenticated;
revoke all on function public.py_resolver_inscripcion(uuid,boolean) from public,anon,authenticated;
grant execute on function public.py_crear_equipo(text,integer,text),public.py_agregar_invitado(uuid,text,integer),public.py_crear_torneo(jsonb),public.py_estado_inscripciones(uuid,text),public.py_inscribir_equipo(uuid,uuid,jsonb),public.py_resolver_inscripcion(uuid,boolean) to authenticated;
commit;
