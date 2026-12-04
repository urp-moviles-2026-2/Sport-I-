begin;
create or replace function public.py_generar_invitacion(p_equipo uuid,p_destinatario uuid default null)
returns public.team_invitations language plpgsql security definer set search_path='' as $$
declare r public.team_invitations; begin
 if auth.uid() is null or not exists(select 1 from public.teams where id=p_equipo and capitan_id=auth.uid()) then raise exception 'Solo capitán'; end if;
 insert into public.team_invitations(team_id,creado_por,codigo,destinatario_id,expira_en) values(p_equipo,auth.uid(),replace(gen_random_uuid()::text,'-',''),p_destinatario,now()+interval '7 days') returning * into r;
 if p_destinatario is not null then insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id) values(p_destinatario,'invitacion_equipo','Invitación a equipo','Tienes una invitación',r.id); end if;
 return r; end; $$;
create or replace function public.py_validar_invitacion(p_codigo text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.team_invitations; begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 select * into r from public.team_invitations where codigo=p_codigo and estado='pendiente' and expira_en>now() and usos<max_usos and (destinatario_id is null or destinatario_id=auth.uid());
 if not found then raise exception 'Invitación inválida'; end if;
 return jsonb_build_object('invitacion',to_jsonb(r),'equipo',(select to_jsonb(t) from public.teams t where id=r.team_id)); end; $$;
create or replace function public.py_aceptar_invitacion(p_codigo text,p_dorsal integer) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.team_invitations; j uuid; u uuid:=auth.uid(); begin
 if u is null then raise exception 'Inicia sesión'; end if;
 select * into r from public.team_invitations where codigo=p_codigo for update;
 if not found or r.estado<>'pendiente' or r.expira_en<=now() or r.usos>=r.max_usos or (r.destinatario_id is not null and r.destinatario_id<>u) then raise exception 'Invitación inválida'; end if;
 perform 1 from public.teams where id=r.team_id and capitan_id=r.creado_por for update;
 if not found then raise exception 'Invitación obsoleta'; end if;
 insert into public.players(user_id,nombre,avatar_url,vinculado_en) select id,nombre,avatar_url,now() from public.profiles where id=u on conflict(user_id) do nothing;
 select id into j from public.players where user_id=u;
 if exists(select 1 from public.team_members where team_id=r.team_id and player_id=j and activo) then raise exception 'Ya eres integrante'; end if;
 insert into public.team_members(team_id,player_id,dorsal) values(r.team_id,j,p_dorsal) on conflict(team_id,player_id) do update set activo=true,dorsal=excluded.dorsal;
 update public.team_invitations set usos=usos+1,estado=case when usos+1=max_usos then 'aceptada' else 'pendiente' end where id=r.id;
 return r.team_id; end; $$;
create or replace function public.py_revocar_invitacion(p_id uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 update public.team_invitations i set estado='revocada' where i.id=p_id and i.estado='pendiente' and exists(select 1 from public.teams t where t.id=i.team_id and t.capitan_id=auth.uid()); if not found then raise exception 'Sin permiso o invitación no pendiente'; end if; end; $$;
create or replace function public.py_transferir_capitania(p_equipo uuid,p_nuevo uuid) returns uuid language plpgsql security definer set search_path='' as $$ declare r uuid; begin
 perform 1 from public.teams where id=p_equipo and capitan_id=auth.uid() for update; if not found then raise exception 'Solo capitán'; end if;
 if not exists(select 1 from public.team_members m join public.players j on j.id=m.player_id where m.team_id=p_equipo and m.activo and j.user_id=p_nuevo) then raise exception 'No es integrante registrado'; end if;
 insert into public.captain_transfers(team_id,capitan_actual_id,nuevo_capitan_id) values(p_equipo,auth.uid(),p_nuevo) returning id into r;
 insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id) values(p_nuevo,'transferencia_capitania','Capitanía','Tienes una solicitud de capitanía',r); return r; end; $$;
create or replace function public.py_resolver_capitania(p_id uuid,p_aceptar boolean) returns void language plpgsql security definer set search_path='' as $$ declare r public.captain_transfers; begin
 select * into r from public.captain_transfers where id=p_id for update;
 if not found or auth.uid() is null or r.nuevo_capitan_id<>auth.uid() or r.estado<>'pendiente' or p_aceptar is null then raise exception 'Sin permiso'; end if;
 if p_aceptar then
 perform 1 from public.teams where id=r.team_id and capitan_id=r.capitan_actual_id for update; if not found then raise exception 'Capitán cambió'; end if;
 if not exists(select 1 from public.team_members m join public.players j on j.id=m.player_id where m.team_id=r.team_id and m.activo and j.user_id=auth.uid()) then raise exception 'No eres integrante activo'; end if;
 update public.teams set capitan_id=auth.uid() where id=r.team_id;
 end if;
 update public.captain_transfers set estado=case when p_aceptar then 'aceptada' else 'rechazada' end where id=p_id; end; $$;
create or replace function public.py_expulsar_integrante(p_equipo uuid,p_integrante uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 perform 1 from public.teams where id=p_equipo and capitan_id=auth.uid() for update; if not found then raise exception 'Solo capitán'; end if;
 update public.team_members m set activo=false where m.id=p_integrante and m.team_id=p_equipo and not exists(select 1 from public.players j where j.id=m.player_id and j.user_id=auth.uid()); if not found then raise exception 'Integrante inválido'; end if; end; $$;

revoke all on function public.py_generar_invitacion(uuid,uuid) from public,anon,authenticated;
grant execute on function public.py_generar_invitacion(uuid,uuid) to authenticated;

revoke all on function public.py_validar_invitacion(text) from public,anon,authenticated;
grant execute on function public.py_validar_invitacion(text) to authenticated;

revoke all on function public.py_aceptar_invitacion(text,integer) from public,anon,authenticated;
grant execute on function public.py_aceptar_invitacion(text,integer) to authenticated;

revoke all on function public.py_revocar_invitacion(uuid) from public,anon,authenticated;
grant execute on function public.py_revocar_invitacion(uuid) to authenticated;

revoke all on function public.py_transferir_capitania(uuid,uuid) from public,anon,authenticated;
grant execute on function public.py_transferir_capitania(uuid,uuid) to authenticated;

revoke all on function public.py_resolver_capitania(uuid,boolean) from public,anon,authenticated;
grant execute on function public.py_resolver_capitania(uuid,boolean) to authenticated;

revoke all on function public.py_expulsar_integrante(uuid,uuid) from public,anon,authenticated;
grant execute on function public.py_expulsar_integrante(uuid,uuid) to authenticated;

commit;
