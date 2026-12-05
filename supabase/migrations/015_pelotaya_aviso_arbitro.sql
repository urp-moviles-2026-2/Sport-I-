begin;
-- Notificación interna al asignar árbitro; no modifica permisos ni resultados.
create or replace function public.py_aviso_arbitro_asignado() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_nombre text;
begin
  if new.arbitro_id is null then return new; end if;
  if tg_op='UPDATE' then
    if new.arbitro_id is not distinct from old.arbitro_id then return new; end if;
  end if;
  select nombre into v_nombre from public.official_tournaments where id=new.tournament_id;
  insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
  values(new.arbitro_id,'partido_programado','Partido asignado',v_nombre || ' · Ronda ' || new.ronda || '. Abre el partido para arbitrar.',new.id,'arbitraje:'||new.id::text)
  on conflict(user_id,source_key) do update set leida=false,creado_en=now(),mensaje=excluded.mensaje;
  return new;
end; $$;
revoke all on function public.py_aviso_arbitro_asignado() from public,anon,authenticated;
drop trigger if exists py_aviso_arbitro_asignado on public.official_matches;
create trigger py_aviso_arbitro_asignado after insert or update of arbitro_id on public.official_matches
for each row execute function public.py_aviso_arbitro_asignado();
-- Incluir asignaciones activas anteriores, sin duplicarlas.
insert into public.notifications(user_id,tipo,titulo,mensaje,referencia_id,source_key)
select m.arbitro_id,'partido_programado','Partido asignado',t.nombre || ' · Ronda ' || m.ronda || '. Abre el partido para arbitrar.',m.id,'arbitraje:'||m.id::text
from public.official_matches m join public.official_tournaments t on t.id=m.tournament_id
where m.arbitro_id is not null and m.estado in ('pendiente','en_juego') and t.estado in ('llaves_generadas','en_competicion')
on conflict(user_id,source_key) do nothing;
commit;
