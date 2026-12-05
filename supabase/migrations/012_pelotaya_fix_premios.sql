begin;

-- Corrección de referencia ambigua a la columna nombre
-- durante la asignación de premios al finalizar un torneo.

create or replace function public.py_premiar_torneo()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin

    if new.estado <> 'finalizado'
       or old.estado = 'finalizado' then
        return new;
    end if;

    -- Insignia para los jugadores del equipo campeón.

    insert into public.user_badges (
        user_id,
        tipo,
        nombre,
        descripcion,
        tournament_id
    )
    select distinct
        p.user_id,
        'campeon',
        'Campeón',
        'Campeón de torneo',
        new.id
    from public.tournament_players p
    where p.registration_id = new.campeon_registration_id
      and p.user_id is not null
      and exists (
          select 1
          from public.match_participations x
          join public.official_matches m
            on m.id = x.match_id
          where x.registration_player_id = p.id
            and x.participo
            and m.estado = 'finalizado'
      )
    on conflict do nothing;

    -- Premios individuales: goleador, asistidor y MVP.

    insert into public.user_badges (
        user_id,
        tipo,
        nombre,
        descripcion,
        tournament_id
    )
    select distinct
        q.user_id,
        q.tipo_premio,
        q.nombre_premio,
        q.nombre_premio,
        new.id
    from (
        select
            s.*,
            v.tipo as tipo_premio,
            v.nombre as nombre_premio,
            v.valor as valor_premio,

            dense_rank() over (
                partition by v.tipo
                order by
                    v.valor desc,

                    case
                        when v.tipo = 'mvp'
                        then s.amarillas + s.rojas
                        else 0
                    end,

                    case
                        when v.tipo = 'mvp'
                        then s.goles
                        else 0
                    end desc,

                    case
                        when v.tipo = 'mvp'
                        then s.asistencias
                        else 0
                    end desc
            ) as puesto

        from public.py_estadisticas_jugadores s

        cross join lateral (
            values
                (
                    'goleador',
                    'Máximo goleador',
                    s.goles
                ),
                (
                    'asistidor',
                    'Máximo asistidor',
                    s.asistencias
                ),
                (
                    'mvp',
                    'MVP del torneo',
                    4 * s.goles
                    + 3 * s.asistencias
                    + 2 * s.victorias
                    - s.amarillas
                    - 4 * s.rojas
                )
        ) v(tipo, nombre, valor)

        where s.tournament_id = new.id
          and s.partidos > 0

    ) q

    where q.puesto = 1
      and q.user_id is not null
      and (
          q.tipo_premio = 'mvp'
          or q.valor_premio > 0
      )

    on conflict do nothing;

    return new;

end;
$$;

revoke all on function public.py_premiar_torneo()
from public, anon, authenticated;

commit;