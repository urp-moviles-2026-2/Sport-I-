-- Complementos para el adaptador remoto. Ejecutar después de 010.
begin;
create or replace function public.py_editar_equipo(p_equipo uuid,p_nombre text,p_escudo text) returns public.teams language plpgsql security definer set search_path='' as $$
declare r public.teams; begin
 if auth.uid() is null or p_nombre is null or char_length(btrim(p_nombre)) not between 3 and 50 then raise exception 'Equipo inválido'; end if;
 update public.teams set nombre=btrim(p_nombre),escudo_url=p_escudo where id=p_equipo and capitan_id=auth.uid() returning * into r;
 if not found then raise exception 'Solo el capitán'; end if; return r;
end; $$;
create or replace function public.py_editar_torneo(p_torneo uuid,p_datos jsonb) returns public.official_tournaments language plpgsql security definer set search_path='' as $$
declare r public.official_tournaments; begin
 if auth.uid() is null or not public.py_es_organizador() then raise exception 'Solo organizador autorizado'; end if;
 if p_datos->>'reglaDesempate' is distinct from 'penales' or (p_datos->>'cierreInscripciones')::timestamptz<=now() then raise exception 'Reglas o fechas inválidas'; end if;
 update public.official_tournaments set nombre=btrim(p_datos->>'nombre'),descripcion=coalesce(p_datos->>'descripcion',''),imagen_url=p_datos->>'imagenUrl',modalidad=(p_datos->>'modalidad')::smallint,max_equipos=(p_datos->>'maxEquipos')::smallint,max_suplentes=(p_datos->>'maxSuplentes')::int,duracion_minutos=(p_datos->>'duracionMinutos')::int,regla_desempate='penales',distrito=btrim(p_datos->>'distrito'),direccion=btrim(p_datos->>'direccion'),latitud=(p_datos->>'latitud')::double precision,longitud=(p_datos->>'longitud')::double precision,precio_inscripcion=(p_datos->>'precioInscripcion')::numeric,premio=coalesce(p_datos->>'premio',''),reglamento=coalesce(p_datos->>'reglamento',''),fecha_inicio=(p_datos->>'fechaInicio')::timestamptz,cierre_inscripciones=(p_datos->>'cierreInscripciones')::timestamptz where id=p_torneo and organizador_id=auth.uid() and estado='borrador' returning * into r;
 if not found then raise exception 'Solo se permite editar un borrador propio'; end if; return r;
end; $$;
-- El contrato existente no recibe dorsal al aceptar; asignar uno libre bajo bloqueo.
create or replace function public.py_aceptar_invitacion_auto(p_codigo text) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.team_invitations; d integer; begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 select * into r from public.team_invitations where codigo=lower(btrim(p_codigo)) for update;
 if not found or r.estado<>'pendiente' or r.expira_en<=now() or r.usos>=r.max_usos or (r.destinatario_id is not null and r.destinatario_id<>auth.uid()) then raise exception 'Invitación inválida'; end if;
 perform 1 from public.teams where id=r.team_id for update;
 select n into d from generate_series(1,99) n where not exists(select 1 from public.team_members m where m.team_id=r.team_id and m.activo and m.dorsal=n) order by n limit 1;
 if d is null then raise exception 'No hay dorsales libres'; end if;
 return public.py_aceptar_invitacion(r.codigo,d);
end; $$;
-- Vista previa limitada: no revela plantilla privada a quien aún no pertenece al equipo.
create or replace function public.py_previsualizar_invitacion(p_codigo text) returns jsonb language plpgsql security definer set search_path='' as $$
declare v jsonb; begin
 v:=public.py_validar_invitacion(lower(btrim(p_codigo)));
 return v||jsonb_build_object('equipo',(v->'equipo')||jsonb_build_object('integrantes','[]'::jsonb));
end; $$;
-- Impedir finalizar un partido sin participación registrada de ambos equipos.
create or replace function public.py_validar_cierre_partido() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.estado='finalizado' and old.estado<>'finalizado' then
 if not exists(select 1 from public.match_participations a join public.tournament_players p on p.id=a.registration_player_id where a.match_id=new.id and a.participo and p.registration_id=new.local_registration_id) or not exists(select 1 from public.match_participations a join public.tournament_players p on p.id=a.registration_player_id where a.match_id=new.id and a.participo and p.registration_id=new.visitante_registration_id) then raise exception 'Registra participación de ambos equipos'; end if;
 end if; return new;
end; $$;
drop trigger if exists py_validar_cierre on public.official_matches;
create trigger py_validar_cierre before update of estado on public.official_matches for each row execute function public.py_validar_cierre_partido();
revoke all on function public.py_validar_cierre_partido() from public,anon,authenticated;
revoke all on function public.py_editar_equipo(uuid,text,text),public.py_editar_torneo(uuid,jsonb),public.py_aceptar_invitacion_auto(text),public.py_previsualizar_invitacion(text) from public,anon,authenticated;
grant execute on function public.py_editar_equipo(uuid,text,text),public.py_editar_torneo(uuid,jsonb),public.py_aceptar_invitacion_auto(text),public.py_previsualizar_invitacion(text) to authenticated;
commit;
