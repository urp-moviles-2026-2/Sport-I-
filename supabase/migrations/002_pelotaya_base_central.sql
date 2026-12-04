-- PelotaYa 002 | Esquema central V1 | Ejecutar después de 001.
-- Migración de creación, una sola vez. No elimina ni modifica las tablas anteriores.
-- Escrituras de negocio reservadas al servidor hasta implementar RPC transaccionales.
begin;

create table public.players (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique references public.profiles(id),
 nombre text not null check (length(btrim(nombre)) between 1 and 100),
 avatar_url text, vinculado_en timestamptz,
 check ((user_id is null) = (vinculado_en is null))
);
create table public.teams (
 id uuid primary key default gen_random_uuid(), nombre text not null check(length(btrim(nombre)) between 2 and 100),
 modalidad smallint not null check(modalidad in (5,7)), escudo_url text,
 capitan_id uuid not null references public.profiles(id), creado_en timestamptz not null default now()
);
create table public.team_members (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id),
 player_id uuid not null references public.players(id), dorsal smallint not null check(dorsal between 0 and 99),
 posicion text, activo boolean not null default true, unique(team_id,player_id)
);
create unique index py_team_dorsal_activo on public.team_members(team_id,dorsal) where activo;
create table public.team_invitations (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id),
 creado_por uuid not null references public.profiles(id), codigo text not null unique,
 destinatario_id uuid references public.profiles(id), estado text not null default 'pendiente' check(estado in ('pendiente','aceptada','rechazada','expirada','revocada')),
 creado_en timestamptz not null default now(), expira_en timestamptz not null,
 max_usos integer not null default 1 check(max_usos>0), usos integer not null default 0,
 check(usos between 0 and max_usos), check(expira_en>creado_en)
);
create table public.captain_transfers (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id),
 capitan_actual_id uuid not null references public.profiles(id), nuevo_capitan_id uuid not null references public.profiles(id),
 estado text not null default 'pendiente' check(estado in ('pendiente','aceptada','rechazada')),
 creado_en timestamptz not null default now(), check(capitan_actual_id<>nuevo_capitan_id)
);
create unique index py_transfer_pending on public.captain_transfers(team_id) where estado='pendiente';

create table public.official_tournaments (
 id uuid primary key default gen_random_uuid(), organizador_id uuid not null references public.profiles(id),
 nombre text not null check(length(btrim(nombre)) between 3 and 120), descripcion text not null default '', imagen_url text,
 modalidad smallint not null check(modalidad in (5,7)), formato text not null default 'eliminacion_directa' check(formato='eliminacion_directa'),
 max_equipos smallint not null check(max_equipos in (4,8,16,32)), max_suplentes integer not null default 0 check(max_suplentes>=0),
 duracion_minutos integer not null check(duracion_minutos>0), regla_desempate text not null check(regla_desempate in ('penales','tiempo_extra','gol_de_oro')),
 distrito text not null, direccion text not null, latitud double precision check(latitud between -90 and 90), longitud double precision check(longitud between -180 and 180),
 precio_inscripcion numeric(12,2) not null default 0 check(precio_inscripcion>=0), premio text not null default '', reglamento text not null default '',
 fecha_inicio timestamptz not null, cierre_inscripciones timestamptz not null,
 estado text not null default 'borrador' check(estado in ('borrador','inscripciones_abiertas','inscripciones_cerradas','llaves_generadas','en_competicion','finalizado','cancelado')),
 campeon_registration_id uuid, creado_en timestamptz not null default now(),
 check(cierre_inscripciones<=fecha_inicio), check((latitud is null)=(longitud is null))
);
create table public.tournament_registrations (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references public.official_tournaments(id),
 team_id uuid not null references public.teams(id), capitan_id uuid not null references public.profiles(id),
 nombre_equipo text not null, escudo_url text, modalidad smallint not null check(modalidad in (5,7)),
 estado text not null default 'pendiente' check(estado in ('pendiente','aprobada','rechazada')),
 fecha_inscripcion timestamptz not null default now(), unique(tournament_id,team_id), unique(tournament_id,id)
);
alter table public.official_tournaments add constraint py_champion_fk foreign key(id,campeon_registration_id) references public.tournament_registrations(tournament_id,id);
create table public.tournament_players (
 id uuid primary key default gen_random_uuid(), registration_id uuid not null references public.tournament_registrations(id),
 player_id uuid not null references public.players(id), user_id uuid references public.profiles(id),
 nombre text not null, dorsal smallint not null check(dorsal between 0 and 99), es_titular boolean not null,
 unique(registration_id,player_id), unique(registration_id,dorsal), unique(registration_id,id)
);
create table public.official_matches (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references public.official_tournaments(id),
 ronda integer not null check(ronda between 1 and 5), orden integer not null check(orden>=0),
 local_registration_id uuid, visitante_registration_id uuid, goles_local integer not null default 0 check(goles_local>=0), goles_visitante integer not null default 0 check(goles_visitante>=0),
 penales_local integer check(penales_local>=0), penales_visitante integer check(penales_visitante>=0), ganador_registration_id uuid,
 siguiente_partido_id uuid, siguiente_posicion text check(siguiente_posicion in ('local','visitante')),
 arbitro_id uuid references public.profiles(id), estado text not null default 'pendiente' check(estado in ('pendiente','en_juego','finalizado')),
 fecha_programada timestamptz, finalizado_en timestamptz,
 unique(tournament_id,ronda,orden), unique(tournament_id,id),
 foreign key(tournament_id,local_registration_id) references public.tournament_registrations(tournament_id,id),
 foreign key(tournament_id,visitante_registration_id) references public.tournament_registrations(tournament_id,id),
 foreign key(tournament_id,ganador_registration_id) references public.tournament_registrations(tournament_id,id),
 foreign key(tournament_id,siguiente_partido_id) references public.official_matches(tournament_id,id),
 check(local_registration_id<>visitante_registration_id), check(siguiente_partido_id<>id),
 check((siguiente_partido_id is null)=(siguiente_posicion is null)), check((penales_local is null)=(penales_visitante is null)),
 check(ganador_registration_id is null or (local_registration_id is not null and visitante_registration_id is not null and ganador_registration_id in (local_registration_id,visitante_registration_id))),
 check(estado<>'finalizado' or (ganador_registration_id is not null and finalizado_en is not null))
);
create table public.match_participations (
 id uuid primary key default gen_random_uuid(), match_id uuid not null references public.official_matches(id),
 registration_player_id uuid not null references public.tournament_players(id), participo boolean not null default false,
 unique(match_id,registration_player_id)
);
create table public.match_events (
 id uuid primary key default gen_random_uuid(), match_id uuid not null references public.official_matches(id),
 registration_player_id uuid not null, registration_id uuid not null,
 tipo text not null check(tipo in ('gol','tarjeta_amarilla','tarjeta_roja')), minuto integer not null check(minuto>=0),
 asistidor_registration_player_id uuid, registrado_por uuid not null references public.profiles(id), creado_en timestamptz not null default now(),
 foreign key(registration_id,registration_player_id) references public.tournament_players(registration_id,id),
 foreign key(registration_id,asistidor_registration_player_id) references public.tournament_players(registration_id,id),
 check(asistidor_registration_player_id<>registration_player_id), check(tipo='gol' or asistidor_registration_player_id is null)
);
create table public.elo_movements (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 match_id uuid not null references public.official_matches(id), elo_anterior numeric(12,4) not null, elo_nuevo numeric(12,4) not null,
 variacion numeric(12,4) generated always as (elo_nuevo-elo_anterior) stored, creado_en timestamptz not null default now(), unique(user_id,match_id)
);
create table public.user_badges (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 tipo text not null check(tipo in ('campeon','goleador','asistidor','mvp','hat_trick','racha_victorias')),
 nombre text not null, descripcion text not null, tournament_id uuid references public.official_tournaments(id), match_id uuid references public.official_matches(id), obtenido_en timestamptz not null default now(),
 check(tournament_id is not null or match_id is not null)
);
create unique index py_badge_once on public.user_badges(user_id,tipo,coalesce(tournament_id,'00000000-0000-0000-0000-000000000000'::uuid),coalesce(match_id,'00000000-0000-0000-0000-000000000000'::uuid));

-- Comunidad privada: participantes históricos, incluso invitados sin cuenta.
create table public.social_groups (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id),
 nombre text not null check(length(btrim(nombre)) between 1 and 100), creado_en timestamptz not null default now()
);
create table public.social_group_members (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.social_groups(id),
 nombre text not null check(length(btrim(nombre)) between 1 and 100), user_id uuid references public.profiles(id), activo boolean not null default true,
 unique(group_id,id), unique(group_id,user_id)
);
create table public.social_sessions (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.social_groups(id),
 nombre text not null, modalidad smallint not null check(modalidad in (5,6,7)), formato text not null check(formato in ('amistoso','triangular')),
 regla text not null check(regla in ('tiempo','goles')), limite integer not null, creado_en timestamptz not null default now(),
 unique(group_id,id), check(limite between 1 and case when regla='tiempo' then 120 else 30 end)
);
create table public.social_session_teams (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.social_sessions(id),
 orden smallint not null check(orden between 0 and 2), nombre text not null, unique(session_id,orden), unique(session_id,id)
);
create table public.social_session_players (
 id uuid primary key default gen_random_uuid(), session_id uuid not null, team_id uuid not null, group_id uuid not null,
 member_id uuid not null, nombre text not null, user_id uuid references public.profiles(id),
 foreign key(group_id,session_id) references public.social_sessions(group_id,id),
 foreign key(group_id,member_id) references public.social_group_members(group_id,id),
 foreign key(session_id,team_id) references public.social_session_teams(session_id,id),
 unique(session_id,member_id), unique(session_id,id), unique(team_id,id)
);
create table public.social_matches (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.social_sessions(id),
 local_team_id uuid not null, visitante_team_id uuid not null, orden integer not null check(orden>=0),
 estado text not null default 'pendiente' check(estado in ('pendiente','en_juego','finalizado')),
 restante_ms bigint not null default 0 check(restante_ms>=0), vence_en timestamptz,
 foreign key(session_id,local_team_id) references public.social_session_teams(session_id,id), foreign key(session_id,visitante_team_id) references public.social_session_teams(session_id,id),
 unique(session_id,orden), unique(session_id,id), check(local_team_id<>visitante_team_id), check(estado='en_juego' or vence_en is null)
);
create table public.social_goals (
 id uuid primary key default gen_random_uuid(), session_id uuid not null, match_id uuid not null, team_id uuid not null,
 scorer_id uuid not null, assist_id uuid, creado_en timestamptz not null default now(),
 foreign key(session_id,match_id) references public.social_matches(session_id,id), foreign key(session_id,team_id) references public.social_session_teams(session_id,id),
 foreign key(team_id,scorer_id) references public.social_session_players(team_id,id), foreign key(team_id,assist_id) references public.social_session_players(team_id,id), check(scorer_id<>assist_id)
);
create table public.social_votes (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.social_sessions(id), voter_id uuid not null, candidate_id uuid not null,
 creado_en timestamptz not null default now(), unique(session_id,voter_id), check(voter_id<>candidate_id),
 foreign key(session_id,voter_id) references public.social_session_players(session_id,id), foreign key(session_id,candidate_id) references public.social_session_players(session_id,id)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 tipo text not null check(tipo in ('invitacion_equipo','transferencia_capitania','inscripcion_aprobada','inscripcion_rechazada','partido_programado','insignia_obtenida','solicitud_organizador','comunidad')),
 titulo text not null, mensaje text not null, referencia_id uuid, leida boolean not null default false, creado_en timestamptz not null default now()
);

-- Índices para consultas y políticas.
create index py_teams_captain on public.teams(capitan_id);
create index py_members_player on public.team_members(player_id);
create index py_tournaments_owner on public.official_tournaments(organizador_id);
create index py_reg_captain on public.tournament_registrations(capitan_id);
create index py_tournament_players_user on public.tournament_players(user_id);
create index py_match_events_match on public.match_events(match_id);
create index py_social_groups_owner on public.social_groups(owner_id);
create index py_social_members_user on public.social_group_members(user_id);
create index py_social_goals_match on public.social_goals(match_id);
create index py_notifications_user on public.notifications(user_id,creado_en desc);

-- Seguridad por defecto: ni anon ni authenticated pueden escribir resultados, roles, ELO o votos.
alter table public.players enable row level security;
revoke all on public.players from public, anon, authenticated;
alter table public.teams enable row level security;
revoke all on public.teams from public, anon, authenticated;
alter table public.team_members enable row level security;
revoke all on public.team_members from public, anon, authenticated;
alter table public.team_invitations enable row level security;
revoke all on public.team_invitations from public, anon, authenticated;
alter table public.captain_transfers enable row level security;
revoke all on public.captain_transfers from public, anon, authenticated;
alter table public.official_tournaments enable row level security;
revoke all on public.official_tournaments from public, anon, authenticated;
alter table public.tournament_registrations enable row level security;
revoke all on public.tournament_registrations from public, anon, authenticated;
alter table public.tournament_players enable row level security;
revoke all on public.tournament_players from public, anon, authenticated;
alter table public.official_matches enable row level security;
revoke all on public.official_matches from public, anon, authenticated;
alter table public.match_participations enable row level security;
revoke all on public.match_participations from public, anon, authenticated;
alter table public.match_events enable row level security;
revoke all on public.match_events from public, anon, authenticated;
alter table public.elo_movements enable row level security;
revoke all on public.elo_movements from public, anon, authenticated;
alter table public.user_badges enable row level security;
revoke all on public.user_badges from public, anon, authenticated;
alter table public.social_groups enable row level security;
revoke all on public.social_groups from public, anon, authenticated;
alter table public.social_group_members enable row level security;
revoke all on public.social_group_members from public, anon, authenticated;
alter table public.social_sessions enable row level security;
revoke all on public.social_sessions from public, anon, authenticated;
alter table public.social_session_teams enable row level security;
revoke all on public.social_session_teams from public, anon, authenticated;
alter table public.social_session_players enable row level security;
revoke all on public.social_session_players from public, anon, authenticated;
alter table public.social_matches enable row level security;
revoke all on public.social_matches from public, anon, authenticated;
alter table public.social_goals enable row level security;
revoke all on public.social_goals from public, anon, authenticated;
alter table public.social_votes enable row level security;
revoke all on public.social_votes from public, anon, authenticated;
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;

-- Lecturas iniciales conservadoras. Las políticas de integrantes/árbitros se ampliarán con las RPC.
-- No publicar códigos de invitación ni perfiles de invitados.
grant select on public.players to authenticated;
create policy py_read_players on public.players for select to authenticated using (user_id = (select auth.uid()));
grant select on public.teams to authenticated;
create policy py_read_teams on public.teams for select to authenticated using (capitan_id = (select auth.uid()));
grant select on public.team_members to authenticated;
create policy py_read_team_members on public.team_members for select to authenticated using (exists (select 1 from public.teams t where t.id=team_id));
grant select on public.team_invitations to authenticated;
create policy py_read_team_invitations on public.team_invitations for select to authenticated using (creado_por = (select auth.uid()) or destinatario_id = (select auth.uid()));
grant select on public.captain_transfers to authenticated;
create policy py_read_captain_transfers on public.captain_transfers for select to authenticated using (capitan_actual_id = (select auth.uid()) or nuevo_capitan_id = (select auth.uid()));
grant select on public.official_tournaments to authenticated;
create policy py_read_official_tournaments on public.official_tournaments for select to authenticated using (organizador_id = (select auth.uid()) or estado not in ('borrador','cancelado'));
grant select on public.tournament_registrations to authenticated;
create policy py_read_tournament_registrations on public.tournament_registrations for select to authenticated using (capitan_id = (select auth.uid()) or exists (select 1 from public.official_tournaments t where t.id=tournament_id and t.organizador_id=(select auth.uid())));
grant select on public.tournament_players to authenticated;
create policy py_read_tournament_players on public.tournament_players for select to authenticated using (exists (select 1 from public.tournament_registrations r where r.id=registration_id));
grant select on public.official_matches to authenticated;
create policy py_read_official_matches on public.official_matches for select to authenticated using (exists (select 1 from public.official_tournaments t where t.id=tournament_id and (t.organizador_id=(select auth.uid()) or t.estado in ('llaves_generadas','en_competicion','finalizado'))));
grant select on public.match_participations to authenticated;
create policy py_read_match_participations on public.match_participations for select to authenticated using (exists (select 1 from public.official_matches m join public.official_tournaments t on t.id=m.tournament_id where m.id=match_id and t.organizador_id=(select auth.uid())));
grant select on public.match_events to authenticated;
create policy py_read_match_events on public.match_events for select to authenticated using (exists (select 1 from public.official_matches m join public.official_tournaments t on t.id=m.tournament_id where m.id=match_id and t.organizador_id=(select auth.uid())));
grant select on public.elo_movements to authenticated;
create policy py_read_elo_movements on public.elo_movements for select to authenticated using (user_id = (select auth.uid()));
grant select on public.user_badges to authenticated;
create policy py_read_user_badges on public.user_badges for select to authenticated using (user_id = (select auth.uid()));
grant select on public.social_groups to authenticated;
create policy py_read_social_groups on public.social_groups for select to authenticated using (owner_id = (select auth.uid()));
grant select on public.social_group_members to authenticated;
create policy py_read_social_group_members on public.social_group_members for select to authenticated using (exists (select 1 from public.social_groups g where g.id=group_id));
grant select on public.social_sessions to authenticated;
create policy py_read_social_sessions on public.social_sessions for select to authenticated using (exists (select 1 from public.social_groups g where g.id=group_id));
grant select on public.social_session_teams to authenticated;
create policy py_read_social_session_teams on public.social_session_teams for select to authenticated using (exists (select 1 from public.social_sessions s where s.id=session_id));
grant select on public.social_session_players to authenticated;
create policy py_read_social_session_players on public.social_session_players for select to authenticated using (exists (select 1 from public.social_sessions s where s.id=session_id));
grant select on public.social_matches to authenticated;
create policy py_read_social_matches on public.social_matches for select to authenticated using (exists (select 1 from public.social_sessions s where s.id=session_id));
grant select on public.social_goals to authenticated;
create policy py_read_social_goals on public.social_goals for select to authenticated using (exists (select 1 from public.social_sessions s where s.id=session_id));
grant select on public.social_votes to authenticated;
create policy py_read_social_votes on public.social_votes for select to authenticated using (exists (select 1 from public.social_sessions s where s.id=session_id));
grant select on public.notifications to authenticated;
create policy py_read_notifications on public.notifications for select to authenticated using (user_id = (select auth.uid()));

-- Única mutación cliente habilitada inicialmente: marcar un aviso propio como leído.
grant update (leida) on public.notifications to authenticated;
create policy py_notification_mark on public.notifications for update to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

commit;
-- La carga inicial, invitaciones, plantillas, sorteo, cronómetro, votos, ELO y demás
-- mutaciones requieren RPC con comprobaciones de pertenencia, permisos y estado.
-- No ejecutar el script legado supabase/torneos.sql para este esquema.
