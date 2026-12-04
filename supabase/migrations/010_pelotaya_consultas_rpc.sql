begin;
-- Consultas explícitas para el adaptador remoto; filas en snake_case.
create or replace function public.py_mis_equipos() returns jsonb language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 return coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('integrantes',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('jugador',to_jsonb(j))) from public.team_members m join public.players j on j.id=m.player_id where m.team_id=t.id and m.activo),'[]'::jsonb))) from public.teams t where t.capitan_id=auth.uid() or exists(select 1 from public.team_members m join public.players j on j.id=m.player_id where m.team_id=t.id and m.activo and j.user_id=auth.uid())),'[]'::jsonb); end; $$;
create or replace function public.py_inscripciones_torneo(p_torneo uuid) returns jsonb language plpgsql security definer set search_path='' as $$ declare t public.official_tournaments; begin
 select * into t from public.official_tournaments where id=p_torneo;
 if not found or auth.uid() is null then raise exception 'Sin permiso'; end if;
 return coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('jugadores',coalesce((select jsonb_agg(to_jsonb(p)) from public.tournament_players p where p.registration_id=r.id),'[]'::jsonb))) from public.tournament_registrations r where r.tournament_id=p_torneo and (t.organizador_id=auth.uid() or r.capitan_id=auth.uid() or (r.estado='aprobada' and t.estado in ('llaves_generadas','en_competicion','finalizado')))),'[]'::jsonb); end; $$;
create or replace function public.py_detalle_partido(p_partido uuid) returns jsonb language plpgsql security definer set search_path='' as $$ declare m public.official_matches; begin
 select x.* into m from public.official_matches x join public.official_tournaments t on t.id=x.tournament_id where x.id=p_partido and (t.organizador_id=auth.uid() or x.arbitro_id=auth.uid() or t.estado in ('llaves_generadas','en_competicion','finalizado'));
 if not found or auth.uid() is null then raise exception 'Sin permiso'; end if;
 return jsonb_build_object('partido',to_jsonb(m),'eventos',coalesce((select jsonb_agg(to_jsonb(e)) from public.match_events e where e.match_id=m.id),'[]'::jsonb),'participaciones',coalesce((select jsonb_agg(to_jsonb(p)) from public.match_participations p where p.match_id=m.id),'[]'::jsonb)); end; $$;
create or replace function public.py_insignias_perfil(p_usuario uuid) returns setof public.user_badges language sql stable security definer set search_path='' as $$ select * from public.user_badges where auth.uid() is not null and user_id=p_usuario order by obtenido_en desc; $$;
create or replace function public.py_historial_elo() returns setof public.elo_movements language sql stable security definer set search_path='' as $$ select * from public.elo_movements where user_id=auth.uid() order by creado_en desc; $$;

revoke all on function public.py_mis_equipos() from public,anon,authenticated;
grant execute on function public.py_mis_equipos() to authenticated;

revoke all on function public.py_inscripciones_torneo(uuid) from public,anon,authenticated;
grant execute on function public.py_inscripciones_torneo(uuid) to authenticated;

revoke all on function public.py_detalle_partido(uuid) from public,anon,authenticated;
grant execute on function public.py_detalle_partido(uuid) to authenticated;

revoke all on function public.py_insignias_perfil(uuid) from public,anon,authenticated;
grant execute on function public.py_insignias_perfil(uuid) to authenticated;

revoke all on function public.py_historial_elo() from public,anon,authenticated;
grant execute on function public.py_historial_elo() to authenticated;

commit;
