-- PelotaYa 004: jornadas privadas del propietario. Requiere 002 y 003.
-- El JSON conserva el contrato móvil y permite comparar versiones; las tablas
-- relacionales se actualizan en la misma transacción. No afecta ELO oficial.
begin;
alter table public.social_sessions add column client_key text;
alter table public.social_sessions add column mobile_snapshot jsonb;
alter table public.social_sessions add constraint py_session_key_unique unique(group_id,client_key);
alter table public.social_sessions add constraint py_session_key_length check(char_length(client_key) between 1 and 100);

create function public.py_listar_jornadas() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(s.mobile_snapshot order by s.creado_en,s.id),'[]'::jsonb)
 from public.social_sessions s join public.social_groups g on g.id=s.group_id
 where g.owner_id=auth.uid() and s.mobile_snapshot is not null;
$$;

create function public.py_guardar_jornada(p_jornada jsonb,p_anterior jsonb default null) returns void
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); gid uuid; sid uuid; anterior jsonb;
 k text:=p_jornada->>'id'; modalidad integer; n integer; limite integer; regla text;
 e record; pl record; p record; gol record; voto record;
 tid uuid; mid uuid; local_id uuid; visita_id uuid; autor_id uuid; asistencia_id uuid; miembro uuid;
 nombres text[]; total integer; estado text; anterior_partido jsonb; v_restante bigint; v_vence bigint;
begin
 if u is null or not exists(select 1 from public.user_roles where user_id=u and role='pelotero') then raise exception 'Cuenta pelotero requerida'; end if;
 if p_jornada is null or jsonb_typeof(p_jornada) <> 'object' or octet_length(p_jornada::text)>500000 or k is null or char_length(k) not between 1 and 100 then raise exception 'Jornada inválida'; end if;
 select id into gid from public.social_groups where owner_id=u and client_key=p_jornada->>'grupoId';
 if gid is null then raise exception 'Grupo no encontrado'; end if;
 perform pg_advisory_xact_lock(hashtextextended(gid::text||':'||k,0));
 select id,mobile_snapshot into sid,anterior from public.social_sessions where group_id=gid and client_key=k for update;
 if anterior=p_jornada then return; end if;
 if anterior is distinct from p_anterior then raise exception 'La jornada cambió en otro dispositivo. Actualiza y vuelve a intentar'; end if;
 modalidad:=(p_jornada->>'modalidad')::integer; limite:=(p_jornada->>'limite')::integer; regla:=p_jornada->>'regla';
 n:=jsonb_array_length(p_jornada->'equipos');
 if modalidad is null or modalidad not in (5,6,7) or n is null or n not in (2,3) or regla is null or regla not in ('tiempo','goles') or limite is null or limite not between 1 and (case when regla='tiempo' then 120 else 30 end) or coalesce(char_length(btrim(p_jornada->>'nombre')),0) not between 1 and 100 then raise exception 'Configuración inválida'; end if;
 if jsonb_typeof(p_jornada->'votos') is distinct from 'object' or jsonb_array_length(p_jornada->'partidos') is distinct from (case when n=3 then 3 else 1 end) then raise exception 'Partidos o votos inválidos'; end if;
 if anterior is not null and (anterior - 'partidos' - 'votos') is distinct from (p_jornada - 'partidos' - 'votos') then raise exception 'No se puede modificar la plantilla histórica'; end if;
 if anterior is not null and exists(select 1 from jsonb_each_text(anterior->'votos') a where (p_jornada->'votos'->>a.key) is distinct from a.value) then raise exception 'No se puede modificar un voto registrado'; end if;
 select array_agg(x.nombre),count(*) into nombres,total from jsonb_array_elements(p_jornada->'equipos') a(eq) cross join lateral jsonb_array_elements_text(a.eq) x(nombre);
 if total<>n*modalidad or (select count(distinct lower(x)) from unnest(nombres) x)<>total then raise exception 'Participantes duplicados o incompletos'; end if;
 if sid is null then
  insert into public.social_sessions(group_id,client_key,nombre,modalidad,formato,regla,limite,creado_en,mobile_snapshot)
  values(gid,k,p_jornada->>'nombre',modalidad,case when n=3 then 'triangular' else 'amistoso' end,regla,limite,(p_jornada->>'creadoEn')::timestamptz,p_jornada) returning id into sid;
  for e in select value as eq,(ordinality-1)::integer as i from jsonb_array_elements(p_jornada->'equipos') with ordinality loop
   if jsonb_array_length(e.eq)<>modalidad then raise exception 'Cantidad de jugadores inválida'; end if;
   insert into public.social_session_teams(session_id,orden,nombre) values(sid,e.i,'Equipo '||(e.i+1)) returning id into tid;
   for pl in select value as nombre from jsonb_array_elements_text(e.eq) loop
    select id into miembro from public.social_group_members where group_id=gid and nombre=pl.nombre and activo order by id limit 1;
    if miembro is null then raise exception 'Jugador ajeno al grupo: %',pl.nombre; end if;
    insert into public.social_session_players(session_id,team_id,group_id,member_id,nombre) values(sid,tid,gid,miembro,pl.nombre);
   end loop;
  end loop;
 else
  update public.social_sessions set mobile_snapshot=p_jornada where id=sid;
 end if;
 for p in select value as j,(ordinality-1)::integer as i from jsonb_array_elements(p_jornada->'partidos') with ordinality loop
  if (p.j->>'local')::integer is distinct from p.i or (p.j->>'visitante')::integer is distinct from ((p.i+1)%n) then raise exception 'Cruce inválido'; end if;
  anterior_partido:=anterior->'partidos'->p.i;
  if anterior_partido is not null and ((anterior_partido->>'id') is distinct from (p.j->>'id') or (anterior_partido->>'estado'='finalizado' and anterior_partido is distinct from p.j)) then raise exception 'Partido histórico no modificable'; end if;
  estado:=p.j->>'estado'; v_restante:=(p.j->>'restanteMs')::bigint; v_vence:=(p.j->>'venceEn')::bigint;
  if estado is null or estado not in ('pendiente','en_juego','finalizado') or v_restante is null or v_restante not between 0 and limite*60000 or (v_vence is not null and (estado<>'en_juego' or regla<>'tiempo')) then raise exception 'Estado de partido inválido'; end if;
  if estado='pendiente' and jsonb_array_length(p.j->'goles')<>0 then raise exception 'Partido pendiente con goles'; end if;
  if p.i>0 and estado<>'pendiente' and p_jornada->'partidos'->(p.i-1)->>'estado' is distinct from 'finalizado' then raise exception 'Completa el partido anterior'; end if;
  select id into local_id from public.social_session_teams where session_id=sid and orden=(p.j->>'local')::integer;
  select id into visita_id from public.social_session_teams where session_id=sid and orden=(p.j->>'visitante')::integer;
  insert into public.social_matches(session_id,local_team_id,visitante_team_id,orden,estado,restante_ms,vence_en)
  values(sid,local_id,visita_id,p.i,estado,v_restante,case when v_vence is null then null else to_timestamp(v_vence/1000.0) end)
  on conflict(session_id,orden) do update set estado=excluded.estado,restante_ms=excluded.restante_ms,vence_en=excluded.vence_en returning id into mid;
  if anterior_partido is not distinct from p.j then continue; end if;
  if regla='goles' and ((select count(*) from jsonb_array_elements(p.j->'goles') x where (x->>'equipo')::integer=p.i)>limite or (select count(*) from jsonb_array_elements(p.j->'goles') x where (x->>'equipo')::integer=(p.i+1)%n)>limite) then raise exception 'Límite de goles excedido'; end if;
  delete from public.social_goals where match_id=mid;
  for gol in select value as j from jsonb_array_elements(p.j->'goles') loop
   select id into tid from public.social_session_teams where session_id=sid and orden=(gol.j->>'equipo')::integer;
   if tid is null or tid not in (local_id,visita_id) then raise exception 'Equipo de gol inválido'; end if;
   select id into autor_id from public.social_session_players where team_id=tid and nombre=gol.j->>'autor';
   asistencia_id:=null;
   if gol.j->>'asistencia' is not null then
    select id into asistencia_id from public.social_session_players where team_id=tid and nombre=gol.j->>'asistencia';
    if asistencia_id is null then raise exception 'Asistidor inválido'; end if;
   end if;
   if autor_id is null or autor_id=asistencia_id then raise exception 'Goleador inválido'; end if;
   insert into public.social_goals(session_id,match_id,team_id,scorer_id,assist_id) values(sid,mid,tid,autor_id,asistencia_id);
  end loop;
 end loop;
 if p_jornada->'votos'<>'{}'::jsonb and exists(select 1 from jsonb_array_elements(p_jornada->'partidos') x where x->>'estado' is distinct from 'finalizado') then raise exception 'Finaliza la jornada antes de votar'; end if;
 for voto in select key,value from jsonb_each_text(p_jornada->'votos') loop
  select id into autor_id from public.social_session_players where session_id=sid and nombre=voto.key;
  select id into asistencia_id from public.social_session_players where session_id=sid and nombre=voto.value;
  if autor_id is null or asistencia_id is null or autor_id=asistencia_id then raise exception 'Voto inválido'; end if;
  insert into public.social_votes(session_id,voter_id,candidate_id) values(sid,autor_id,asistencia_id) on conflict(session_id,voter_id) do nothing;
 end loop;
end;
$$;
revoke all on function public.py_listar_jornadas() from public,anon,authenticated;
revoke all on function public.py_guardar_jornada(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.py_listar_jornadas() to authenticated;
grant execute on function public.py_guardar_jornada(jsonb,jsonb) to authenticated;
commit;
