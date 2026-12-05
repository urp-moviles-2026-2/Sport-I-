begin;
-- Reloj oficial persistente. No altera los resultados ni el historial previo.
alter table public.official_matches add column if not exists reloj_segundos integer not null default 0 check(reloj_segundos>=0);
alter table public.official_matches add column if not exists reloj_desde timestamptz;
alter table public.official_matches add column if not exists reloj_fase text not null default 'primer_tiempo' check(reloj_fase in ('primer_tiempo','medio_tiempo','segundo_tiempo','penales','finalizado'));

-- Una vez asignado el árbitro, las RPC existentes de acta solo aceptan su cuenta.
-- Conservamos la vía administrativa anterior para partidos SIN asignación, por compatibilidad.
create or replace function public.py_partido_autorizado(p_partido uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.official_matches m join public.official_tournaments t on t.id=m.tournament_id where m.id=p_partido and t.estado='en_competicion' and (m.arbitro_id=auth.uid() or (m.arbitro_id is null and t.organizador_id=auth.uid() and public.py_es_organizador())));
$$;
create or replace function public.py_asignar_arbitro(p_partido uuid,p_usuario uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m public.official_matches; t public.official_tournaments;
begin
 select * into m from public.official_matches where id=p_partido for update;
 if not found or m.estado<>'pendiente' then raise exception 'Solo se asigna árbitro a un partido pendiente'; end if;
 select * into t from public.official_tournaments where id=m.tournament_id;
 if auth.uid() is null or t.organizador_id<>auth.uid() or not public.py_es_organizador() or t.estado not in ('llaves_generadas','en_competicion') then raise exception 'Sin permiso'; end if;
 if p_usuario is null or not exists(select 1 from public.profiles where id=p_usuario) then raise exception 'Cuenta de árbitro inexistente'; end if;
 if p_usuario=t.organizador_id then raise exception 'Asigna una cuenta diferente del organizador'; end if;
 if exists(select 1 from public.tournament_players p join public.tournament_registrations r on r.id=p.registration_id where r.tournament_id=t.id and r.estado='aprobada' and p.user_id=p_usuario) then raise exception 'El árbitro no debe participar como jugador en este torneo'; end if;
 update public.official_matches set arbitro_id=p_usuario where id=m.id;
end; $$;

create or replace function public.py_asignar_arbitro_correo(p_partido uuid,p_correo text) returns uuid
language plpgsql security definer set search_path='' as $$
declare m public.official_matches; t public.official_tournaments; u uuid;
begin
 select * into m from public.official_matches where id=p_partido for update;
 if not found or m.estado<>'pendiente' then raise exception 'Solo se asigna árbitro a un partido pendiente'; end if;
 select * into t from public.official_tournaments where id=m.tournament_id;
 if auth.uid() is null or t.organizador_id<>auth.uid() or not public.py_es_organizador() or t.estado not in ('llaves_generadas','en_competicion') then raise exception 'Sin permiso'; end if;
 select a.id into u from auth.users a join public.profiles p on p.id=a.id where lower(a.email)=lower(btrim(p_correo)) limit 1;
 if u is null then raise exception 'No se encontró una cuenta registrada con ese correo'; end if;
 if u=t.organizador_id then raise exception 'Asigna una cuenta diferente del organizador'; end if;
 if exists(select 1 from public.tournament_players p join public.tournament_registrations r on r.id=p.registration_id where r.tournament_id=t.id and r.estado='aprobada' and p.user_id=u) then raise exception 'El árbitro no debe participar como jugador en este torneo'; end if;
 perform public.py_asignar_arbitro(p_partido,u);
 return u;
end; $$;

create or replace function public.py_control_reloj(p_partido uuid,p_accion text) returns void
language plpgsql security definer set search_path='' as $$
declare m public.official_matches; dur int; seg int; limite int; ahora timestamptz;
begin
 select * into m from public.official_matches where id=p_partido for update;
 if not found or auth.uid() is null or m.arbitro_id is distinct from auth.uid() or not public.py_partido_autorizado(p_partido) then raise exception 'Solo el árbitro asignado puede controlar el reloj'; end if;
 ahora:=clock_timestamp();
 select duracion_minutos*60 into dur from public.official_tournaments where id=m.tournament_id;
 if p_accion='iniciar' then
  perform public.py_iniciar_partido(p_partido);
  update public.official_matches set reloj_fase='primer_tiempo',reloj_segundos=0,reloj_desde=ahora where id=p_partido;
  return;
 end if;
 if m.estado<>'en_juego' then raise exception 'El partido no está en juego'; end if;
 limite:=case when m.reloj_fase='primer_tiempo' then dur/2 else dur end;
 seg:=least(limite,m.reloj_segundos+case when m.reloj_desde is null then 0 else greatest(0,floor(extract(epoch from (ahora-m.reloj_desde)))::int) end);
 if p_accion='pausar' and m.reloj_fase in ('primer_tiempo','segundo_tiempo') then
  update public.official_matches set reloj_segundos=seg,reloj_desde=null where id=p_partido;
 elsif p_accion='reanudar' and m.reloj_fase in ('primer_tiempo','segundo_tiempo') and m.reloj_desde is null and seg<limite then
  update public.official_matches set reloj_desde=ahora where id=p_partido;
 elsif p_accion='medio_tiempo' and m.reloj_fase='primer_tiempo' then
  update public.official_matches set reloj_fase='medio_tiempo',reloj_segundos=dur/2,reloj_desde=null where id=p_partido;
 elsif p_accion='segundo_tiempo' and m.reloj_fase='medio_tiempo' then
  update public.official_matches set reloj_fase='segundo_tiempo',reloj_segundos=dur/2,reloj_desde=ahora where id=p_partido;
 elsif p_accion='penales' and m.reloj_fase='segundo_tiempo' and m.goles_local=m.goles_visitante then
  update public.official_matches set reloj_fase='penales',reloj_segundos=dur,reloj_desde=null where id=p_partido;
 else raise exception 'Acción de reloj no disponible'; end if;
end; $$;

create or replace function public.py_detener_reloj_final() returns trigger language plpgsql set search_path='' as $$
declare dur int; limite int;
begin
 if new.estado='finalizado' and old.estado<>'finalizado' then
  select duracion_minutos*60 into dur from public.official_tournaments where id=new.tournament_id;
  limite:=case when old.reloj_fase='primer_tiempo' then dur/2 else dur end;
  new.reloj_segundos:=least(limite,old.reloj_segundos+case when old.reloj_desde is null then 0 else greatest(0,floor(extract(epoch from (clock_timestamp()-old.reloj_desde)))::int) end);
  new.reloj_desde:=null; new.reloj_fase:='finalizado';
 end if;
 return new;
end; $$;
drop trigger if exists py_detener_reloj_final on public.official_matches;
create trigger py_detener_reloj_final before update of estado on public.official_matches for each row execute function public.py_detener_reloj_final();
revoke all on function public.py_asignar_arbitro_correo(uuid,text),public.py_control_reloj(uuid,text),public.py_detener_reloj_final() from public,anon,authenticated;
grant execute on function public.py_asignar_arbitro_correo(uuid,text),public.py_control_reloj(uuid,text) to authenticated;
commit;
