begin;
create or replace function public.py_generar_llaves(p_torneo uuid) returns void language plpgsql security definer set search_path='' as $$
declare t public.official_tournaments; ids uuid[]; n int; r int:=1; i int; begin
 select * into t from public.official_tournaments where id=p_torneo for update;
 if not found or auth.uid() is null or t.organizador_id<>auth.uid() or not public.py_es_organizador() or t.estado<>'inscripciones_cerradas' then raise exception 'Sin permiso o estado inválido'; end if;
 select array_agg(id order by random()) into ids from public.tournament_registrations where tournament_id=p_torneo and estado='aprobada';
 if coalesce(array_length(ids,1),0)<>t.max_equipos then raise exception 'Faltan equipos aprobados'; end if;
 n:=t.max_equipos/2;
 while n>=1 loop
 for i in 0..n-1 loop
 insert into public.official_matches(tournament_id,ronda,orden,local_registration_id,visitante_registration_id) values(p_torneo,r,i,case when r=1 then ids[i*2+1] end,case when r=1 then ids[i*2+2] end);
 end loop; r:=r+1; n:=n/2; end loop;
 update public.official_matches m set siguiente_partido_id=s.id,siguiente_posicion=case when m.orden%2=0 then 'local' else 'visitante' end from public.official_matches s where m.tournament_id=p_torneo and s.tournament_id=p_torneo and s.ronda=m.ronda+1 and s.orden=m.orden/2;
 update public.official_tournaments set estado='llaves_generadas' where id=p_torneo; end; $$;
create or replace function public.py_iniciar_torneo(p_torneo uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 update public.official_tournaments set estado='en_competicion' where id=p_torneo and organizador_id=auth.uid() and public.py_es_organizador() and estado='llaves_generadas'; if not found then raise exception 'Sin permiso o estado inválido'; end if; end; $$;
create or replace function public.py_partido_autorizado(p_partido uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.official_matches m join public.official_tournaments t on t.id=m.tournament_id where m.id=p_partido and t.estado='en_competicion' and ((t.organizador_id=auth.uid() and public.py_es_organizador()) or m.arbitro_id=auth.uid())); $$;
create or replace function public.py_asignar_arbitro(p_partido uuid,p_usuario uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 update public.official_matches m set arbitro_id=p_usuario where m.id=p_partido and m.estado='pendiente' and exists(select 1 from public.official_tournaments t where t.id=m.tournament_id and t.organizador_id=auth.uid() and public.py_es_organizador() and t.estado in ('llaves_generadas','en_competicion')); if not found then raise exception 'Sin permiso'; end if; end; $$;
create or replace function public.py_iniciar_partido(p_partido uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 update public.official_matches set estado='en_juego' where id=p_partido and estado='pendiente' and local_registration_id is not null and visitante_registration_id is not null and public.py_partido_autorizado(p_partido); if not found then raise exception 'Partido no disponible'; end if; end; $$;
create or replace function public.py_registrar_participacion(p_partido uuid,p_jugador uuid,p_participo boolean) returns void language plpgsql security definer set search_path='' as $$ declare m public.official_matches; begin
 select * into m from public.official_matches where id=p_partido for update; if not found or m.estado<>'en_juego' or not public.py_partido_autorizado(p_partido) or p_participo is null then raise exception 'Sin permiso'; end if;
 if not exists(select 1 from public.tournament_players where id=p_jugador and registration_id in(m.local_registration_id,m.visitante_registration_id)) then raise exception 'Jugador inválido'; end if;
 if not p_participo and exists(select 1 from public.match_events where match_id=p_partido and (registration_player_id=p_jugador or asistidor_registration_player_id=p_jugador)) then raise exception 'Jugador tiene eventos'; end if;
 insert into public.match_participations(match_id,registration_player_id,participo) values(p_partido,p_jugador,p_participo) on conflict(match_id,registration_player_id) do update set participo=excluded.participo; end; $$;
create or replace function public.py_registrar_evento(p_partido uuid,p_jugador uuid,p_tipo text,p_minuto int,p_asistidor uuid default null) returns uuid language plpgsql security definer set search_path='' as $$ declare m public.official_matches; r uuid; e uuid; begin
 select * into m from public.official_matches where id=p_partido for update; if not found or m.estado<>'en_juego' or not public.py_partido_autorizado(p_partido) then raise exception 'Sin permiso'; end if;
 select registration_id into r from public.tournament_players where id=p_jugador and registration_id in(m.local_registration_id,m.visitante_registration_id); if not found then raise exception 'Jugador inválido'; end if;
 if p_minuto is null or p_minuto<0 or p_minuto>(select duracion_minutos from public.official_tournaments where id=m.tournament_id) then raise exception 'Minuto inválido'; end if;
 if p_asistidor is not null and (p_tipo<>'gol' or p_asistidor=p_jugador or not exists(select 1 from public.tournament_players where id=p_asistidor and registration_id=r)) then raise exception 'Asistencia inválida'; end if;
 perform public.py_registrar_participacion(p_partido,p_jugador,true); if p_asistidor is not null then perform public.py_registrar_participacion(p_partido,p_asistidor,true); end if;
 insert into public.match_events(match_id,registration_player_id,registration_id,tipo,minuto,asistidor_registration_player_id,registrado_por) values(p_partido,p_jugador,r,p_tipo,p_minuto,p_asistidor,auth.uid()) returning id into e;
 if p_tipo='gol' then update public.official_matches set goles_local=goles_local+case when r=m.local_registration_id then 1 else 0 end,goles_visitante=goles_visitante+case when r=m.visitante_registration_id then 1 else 0 end where id=p_partido; end if; return e; end; $$;
create or replace function public.py_eliminar_evento(p_evento uuid) returns void language plpgsql security definer set search_path='' as $$ declare e public.match_events; m public.official_matches; begin
 select * into e from public.match_events where id=p_evento; if not found then raise exception 'Evento inexistente'; end if;
 select * into m from public.official_matches where id=e.match_id for update; if m.estado<>'en_juego' or not public.py_partido_autorizado(m.id) then raise exception 'Sin permiso'; end if;
 delete from public.match_events where id=p_evento; if found and e.tipo='gol' then update public.official_matches set goles_local=goles_local-case when e.registration_id=m.local_registration_id then 1 else 0 end,goles_visitante=goles_visitante-case when e.registration_id=m.visitante_registration_id then 1 else 0 end where id=m.id; end if; end; $$;
create or replace function public.py_finalizar_partido(p_partido uuid,p_penales_local int default null,p_penales_visitante int default null) returns uuid language plpgsql security definer set search_path='' as $$ declare m public.official_matches; w uuid; t uuid; begin
 select tournament_id into t from public.official_matches where id=p_partido; perform 1 from public.official_tournaments where id=t for update;
 select * into m from public.official_matches where id=p_partido for update; if not found or m.estado<>'en_juego' or not public.py_partido_autorizado(p_partido) then raise exception 'Sin permiso'; end if;
 if m.goles_local=m.goles_visitante then
 if p_penales_local is null or p_penales_visitante is null or p_penales_local<0 or p_penales_visitante<0 or p_penales_local=p_penales_visitante then raise exception 'Penales inválidos'; end if;
 w:=case when p_penales_local>p_penales_visitante then m.local_registration_id else m.visitante_registration_id end;
 else if p_penales_local is not null or p_penales_visitante is not null then raise exception 'No corresponde tanda'; end if; w:=case when m.goles_local>m.goles_visitante then m.local_registration_id else m.visitante_registration_id end; end if;
 update public.official_matches set estado='finalizado',ganador_registration_id=w,penales_local=p_penales_local,penales_visitante=p_penales_visitante,finalizado_en=now() where id=m.id;
 if m.siguiente_partido_id is null then update public.official_tournaments set estado='finalizado',campeon_registration_id=w where id=t;
 elsif m.siguiente_posicion='local' then update public.official_matches set local_registration_id=w where id=m.siguiente_partido_id;
 else update public.official_matches set visitante_registration_id=w where id=m.siguiente_partido_id; end if; return w; end; $$;

revoke all on function public.py_generar_llaves(uuid) from public,anon,authenticated;
grant execute on function public.py_generar_llaves(uuid) to authenticated;

revoke all on function public.py_iniciar_torneo(uuid) from public,anon,authenticated;
grant execute on function public.py_iniciar_torneo(uuid) to authenticated;

revoke all on function public.py_partido_autorizado(uuid) from public,anon,authenticated;

revoke all on function public.py_asignar_arbitro(uuid,uuid) from public,anon,authenticated;
grant execute on function public.py_asignar_arbitro(uuid,uuid) to authenticated;

revoke all on function public.py_iniciar_partido(uuid) from public,anon,authenticated;
grant execute on function public.py_iniciar_partido(uuid) to authenticated;

revoke all on function public.py_registrar_participacion(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.py_registrar_participacion(uuid,uuid,boolean) to authenticated;

revoke all on function public.py_registrar_evento(uuid,uuid,text,int,uuid) from public,anon,authenticated;
grant execute on function public.py_registrar_evento(uuid,uuid,text,int,uuid) to authenticated;

revoke all on function public.py_eliminar_evento(uuid) from public,anon,authenticated;
grant execute on function public.py_eliminar_evento(uuid) to authenticated;

revoke all on function public.py_finalizar_partido(uuid,int,int) from public,anon,authenticated;
grant execute on function public.py_finalizar_partido(uuid,int,int) to authenticated;

commit;
