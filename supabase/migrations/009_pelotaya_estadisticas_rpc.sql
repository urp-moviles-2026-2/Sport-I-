begin;
-- ELO: tanda de penales cuenta como victoria/derrota. Solo participantes registrados.
create or replace function public.py_actualizar_elo() returns trigger language plpgsql security definer set search_path='' as $$
declare a numeric; b numeric; j record; anterior numeric; esperado numeric; resultado numeric; begin
 if new.estado<>'finalizado' or old.estado='finalizado' then return new; end if;
 -- Serializar cálculo global para evitar movimientos concurrentes del mismo jugador.
 perform pg_advisory_xact_lock(729005);
 select avg(coalesce((select e.elo_nuevo from public.elo_movements e where e.user_id=p.user_id order by e.creado_en desc,e.id desc limit 1),1000)) into a from public.match_participations m join public.tournament_players p on p.id=m.registration_player_id where m.match_id=new.id and m.participo and p.registration_id=new.local_registration_id;
 select avg(coalesce((select e.elo_nuevo from public.elo_movements e where e.user_id=p.user_id order by e.creado_en desc,e.id desc limit 1),1000)) into b from public.match_participations m join public.tournament_players p on p.id=m.registration_player_id where m.match_id=new.id and m.participo and p.registration_id=new.visitante_registration_id;
 a:=coalesce(a,1000); b:=coalesce(b,1000);
 for j in select distinct p.user_id,p.registration_id from public.match_participations m join public.tournament_players p on p.id=m.registration_player_id where m.match_id=new.id and m.participo and p.user_id is not null loop
 select e.elo_nuevo into anterior from public.elo_movements e where e.user_id=j.user_id order by e.creado_en desc,e.id desc limit 1;
 anterior:=coalesce(anterior,1000); esperado:=1/(1+power(10::numeric,(case when j.registration_id=new.local_registration_id then b-a else a-b end)/400)); resultado:=case when j.registration_id=new.ganador_registration_id then 1 else 0 end;
 insert into public.elo_movements(user_id,match_id,elo_anterior,elo_nuevo,creado_en) values(j.user_id,new.id,anterior,round(anterior+32*(resultado-esperado),4),clock_timestamp()) on conflict(user_id,match_id) do nothing;
 end loop;
 insert into public.user_badges(user_id,tipo,nombre,descripcion,match_id) select p.user_id,'hat_trick','Hat-trick','Tres goles en un partido',new.id from public.match_events e join public.tournament_players p on p.id=e.registration_player_id where e.match_id=new.id and e.tipo='gol' and p.user_id is not null group by p.user_id having count(*)>=3 on conflict do nothing;
 return new; end; $$;
create trigger py_elo_finalizado after update of estado on public.official_matches for each row execute function public.py_actualizar_elo();
-- Agregación de estadísticas oficiales por jugador de plantilla.
create or replace view public.py_estadisticas_jugadores as
select r.tournament_id,p.id as registration_player_id,p.player_id,p.user_id,p.nombre,
 (select count(*) from public.match_participations x join public.official_matches m on m.id=x.match_id where x.registration_player_id=p.id and x.participo and m.estado='finalizado') as partidos,
 (select count(*) from public.match_events e join public.official_matches m on m.id=e.match_id where e.registration_player_id=p.id and e.tipo='gol' and m.estado='finalizado') as goles,
 (select count(*) from public.match_events e join public.official_matches m on m.id=e.match_id where e.asistidor_registration_player_id=p.id and m.estado='finalizado') as asistencias,
 (select count(*) from public.match_participations x join public.official_matches m on m.id=x.match_id where x.registration_player_id=p.id and x.participo and m.estado='finalizado' and m.ganador_registration_id=p.registration_id) as victorias,
 (select count(*) from public.match_participations x join public.official_matches m on m.id=x.match_id where x.registration_player_id=p.id and x.participo and m.estado='finalizado' and m.ganador_registration_id<>p.registration_id) as derrotas,
 (select count(*) from public.match_events e join public.official_matches m on m.id=e.match_id where e.registration_player_id=p.id and e.tipo='tarjeta_amarilla' and m.estado='finalizado') as amarillas,
 (select count(*) from public.match_events e join public.official_matches m on m.id=e.match_id where e.registration_player_id=p.id and e.tipo='tarjeta_roja' and m.estado='finalizado') as rojas
from public.tournament_players p join public.tournament_registrations r on r.id=p.registration_id where r.estado='aprobada';
revoke all on public.py_estadisticas_jugadores from public,anon,authenticated;
create or replace function public.py_ranking_torneo(p_torneo uuid) returns jsonb language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null or not exists(select 1 from public.official_tournaments where id=p_torneo and (organizador_id=auth.uid() or estado in ('llaves_generadas','en_competicion','finalizado'))) then raise exception 'Sin permiso'; end if;
 return coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('puntos_mvp',4*s.goles+3*s.asistencias+2*s.victorias-s.amarillas-4*s.rojas) order by (4*s.goles+3*s.asistencias+2*s.victorias-s.amarillas-4*s.rojas) desc,s.amarillas+s.rojas,s.goles desc,s.asistencias desc) from public.py_estadisticas_jugadores s where s.tournament_id=p_torneo and s.partidos>0),'[]'::jsonb); end; $$;
create or replace function public.py_premiar_torneo() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.estado<>'finalizado' or old.estado='finalizado' then return new; end if;
 insert into public.user_badges(user_id,tipo,nombre,descripcion,tournament_id) select distinct p.user_id,'campeon','Campeón','Campeón de torneo',new.id from public.tournament_players p where p.registration_id=new.campeon_registration_id and p.user_id is not null and exists(select 1 from public.match_participations x join public.official_matches m on m.id=x.match_id where x.registration_player_id=p.id and x.participo and m.estado='finalizado') on conflict do nothing;
 insert into public.user_badges(user_id,tipo,nombre,descripcion,tournament_id)
 select distinct user_id,tipo,nombre,nombre,new.id from (select s.*,v.tipo,v.nombre,v.valor,dense_rank() over(partition by v.tipo order by v.valor desc,case when v.tipo='mvp' then s.amarillas+s.rojas else 0 end,case when v.tipo='mvp' then s.goles else 0 end desc,case when v.tipo='mvp' then s.asistencias else 0 end desc) as puesto from public.py_estadisticas_jugadores s cross join lateral (values ('goleador','Máximo goleador',s.goles),('asistidor','Máximo asistidor',s.asistencias),('mvp','MVP del torneo',4*s.goles+3*s.asistencias+2*s.victorias-s.amarillas-4*s.rojas)) v(tipo,nombre,valor) where s.tournament_id=new.id and s.partidos>0) q where puesto=1 and user_id is not null and (tipo='mvp' or valor>0) on conflict do nothing;
 return new; end; $$;
create trigger py_premios_finalizado after update of estado on public.official_tournaments for each row execute function public.py_premiar_torneo();
create or replace function public.py_estadisticas_perfil(p_usuario uuid) returns jsonb language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null or p_usuario is null then raise exception 'Inicia sesión'; end if;
 return (select jsonb_build_object('userId',p_usuario,'partidos',coalesce(sum(partidos),0),'goles',coalesce(sum(goles),0),'asistencias',coalesce(sum(asistencias),0),'victorias',coalesce(sum(victorias),0),'derrotas',coalesce(sum(derrotas),0),'torneosParticipados',count(distinct tournament_id) filter(where partidos>0),'titulos',(select count(*) from public.user_badges where user_id=p_usuario and tipo='campeon'),'elo',coalesce((select elo_nuevo from public.elo_movements where user_id=p_usuario order by creado_en desc,id desc limit 1),1000)) from public.py_estadisticas_jugadores where user_id=p_usuario); end; $$;

revoke all on function public.py_actualizar_elo() from public,anon,authenticated;

revoke all on function public.py_ranking_torneo(uuid) from public,anon,authenticated;
grant execute on function public.py_ranking_torneo(uuid) to authenticated;

revoke all on function public.py_premiar_torneo() from public,anon,authenticated;

revoke all on function public.py_estadisticas_perfil(uuid) from public,anon,authenticated;
grant execute on function public.py_estadisticas_perfil(uuid) to authenticated;

commit;
