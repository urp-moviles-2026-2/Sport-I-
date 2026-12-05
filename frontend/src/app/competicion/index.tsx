import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  Stack,
  useRouter,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../../context/SesionContext';
import { createRepository } from '../../features/competicion/remoteRepository';
import { rank } from '../../features/competicion/engine';

import type {
  Torneo,
  Partido,
  InscripcionDetalle,
  EventoPartido,
  ParticipacionPartido,
  EstadisticasTorneo,
  EstadisticasPerfil,
  MovimientoElo,
  InsigniaUsuario,
  TipoEventoPartido,
} from '../../contracts/pelotaya';

const ESTADOS: Record<string, string> = {
  borrador: 'Borrador',
  inscripciones_abiertas: 'Inscripciones abiertas',
  inscripciones_cerradas: 'Inscripciones cerradas',
  llaves_generadas: 'Llaves generadas',
  en_competicion: 'En competición',
  finalizado: 'Finalizado',
  cancelado: 'Cancelado',
  pendiente: 'Pendiente',
  en_juego: 'En juego',
};

const EVENTOS: Record<string, string> = {
  gol: 'Gol',
  tarjeta_amarilla: 'Tarjeta amarilla',
  tarjeta_roja: 'Tarjeta roja',
};

function estadoLegible(estado: string) {
  return ESTADOS[estado] ?? estado.replace(/_/g, ' ');
}

export default function Competicion() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{ tid?: string }>();

  const { usuario, puedeOrganizar, rolActivo } = useSesion();

  const repo = useMemo(
    () =>
      usuario
        ? createRepository(
            usuario.id,
            puedeOrganizar && rolActivo === 'organizador'
          )
        : null,
    [usuario?.id, puedeOrganizar, rolActivo]
  );

  const [ts, T] = useState<Torneo[]>([]);
  const [tid, TI] = useState(params.tid ?? '');
  const [ms, M] = useState<Partido[]>([]);
  const [es, E] = useState<InscripcionDetalle[]>([]);
  const [mid, MI] = useState('');
  const [ev, EV] = useState<EventoPartido[]>([]);
  const [ps, PS] = useState<ParticipacionPartido[]>([]);
  const [st, ST] = useState<EstadisticasTorneo>();
  const [profile, P] = useState<EstadisticasPerfil>();
  const [elo, EL] = useState<MovimientoElo[]>([]);
  const [badges, B] = useState<InsigniaUsuario[]>([]);
  const [err, ERR] = useState('');
  const [busy, Busy] = useState(false);
  const [minute, Min] = useState('1');
  const [assist, A] = useState('');
  const [ref, R] = useState('');
  const [pl, PL] = useState('');
  const [pv, PV] = useState('');

  async function refresh() {
    if (!repo || !usuario) return;

    const list = await repo.listarTorneos();

    T(list);

    const torneo =
      list.find((x) => x.id === tid) ?? list[0];

    if (!torneo) {
      TI('');
      M([]);
      E([]);
      ST(undefined);
      MI('');
      EV([]);
      PS([]);
      return;
    }

    TI(torneo.id);

    const [
      matches,
      teams,
      stats,
      prof,
      hist,
      ins,
    ] = await Promise.all([
      repo.obtenerPartidos(torneo.id),
      repo.obtenerEquipos(torneo.id),
      repo.obtenerEstadisticasTorneo(torneo.id),
      repo.obtenerEstadisticasPerfil(usuario.id),
      repo.obtenerHistorialElo(usuario.id),
      repo.obtenerInsignias(usuario.id),
    ]);

    M(matches);
    E(teams);
    ST(stats);
    P(prof);
    EL(hist);
    B(ins);

    if (matches.some((x) => x.id === mid)) {
      EV(await repo.obtenerEventos(mid));
      PS(await repo.obtenerParticipaciones(mid));
    } else {
      MI('');
      EV([]);
      PS([]);
    }
  }

  useFocusEffect(
    useCallback(() => {
      refresh().catch((e) => ERR(String(e)));
    }, [repo, tid, mid])
  );

  async function act(fn: () => Promise<unknown>) {
    if (busy) return;

    Busy(true);
    ERR('');

    try {
      await fn();
      await refresh();
    } catch (e) {
      ERR(e instanceof Error ? e.message : String(e));
    } finally {
      Busy(false);
    }
  }

  const t = ts.find((x) => x.id === tid);
  const m = ms.find((x) => x.id === mid);

  const name = (r: string | null) =>
    es.find((e) => e.id === r)?.nombreEquipo ??
    'Por definir';

  const players = es
    .filter(
      (e) =>
        m &&
        [
          m.localRegistrationId,
          m.visitanteRegistrationId,
        ].includes(e.id)
    )
    .flatMap((e) => e.jugadores);

  const owner =
    !!usuario &&
    puedeOrganizar &&
    rolActivo === 'organizador' &&
    t?.organizadorId === usuario.id;

  const can =
    !!usuario &&
    !!m &&
    (owner || m.arbitroId === usuario.id);

  const rondas = [...new Set(ms.map((x) => x.ronda))]
    .sort((a, b) => a - b);

  const ultimaRonda = Math.max(
    0,
    ...ms.map((x) => x.ronda)
  );

  function nombreRonda(ronda: number) {
    if (ronda === ultimaRonda) return 'Final';

    if (ronda === ultimaRonda - 1)
      return 'Semifinales';

    if (ronda === ultimaRonda - 2)
      return 'Cuartos de final';

    return `Ronda ${ronda}`;
  }

  function btn(
    label: string,
    fn: () => void,
    id: string = label,
    variant: 'primary' | 'secondary' | 'danger' = 'primary'
  ) {
    return (
      <Pressable
        key={id}
        disabled={busy}
        onPress={fn}
        style={({ pressed }) => [
          s.btn,
          variant === 'secondary' && s.btnSecondary,
          variant === 'danger' && s.btnDanger,
          busy && s.disabled,
          pressed && s.pressed,
        ]}
      >
        <Text
          style={[
            s.bt,
            variant !== 'primary' && s.btSecondary,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  function txt(value: string) {
    return <Text style={s.text}>{value}</Text>;
  }

  function input(
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    numeric = false
  ) {
    return (
      <TextInput
        style={s.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#899486"
        keyboardType={numeric ? 'number-pad' : 'default'}
      />
    );
  }

  function metric(
    label: string,
    value: string | number
  ) {
    return (
      <View style={s.metric}>
        <Text style={s.metricValue}>{value}</Text>
        <Text style={s.metricLabel}>{label}</Text>
      </View>
    );
  }

  function errorMessage() {
    if (!err) return null;

    return (
      <View style={s.errorBox}>
        <Text style={s.errorText}>{err}</Text>
      </View>
    );
  }

  const pages = [
    {
      route: 'estadisticas',
      label: 'Estadísticas',
      icon: '📊',
    },
    {
      route: 'rankings',
      label: 'Rankings',
      icon: '📈',
    },
    {
      route: 'campeon',
      label: 'Campeón',
      icon: '🏆',
    },
    {
      route: 'rendimiento',
      label: 'Mi rendimiento',
      icon: '⚽',
    },
    {
      route: 'insignias',
      label: 'Mis insignias',
      icon: '🎖️',
    },
  ] as const;

  const equipoMasGoleador =
    st && st.partidosJugados > 0
      ? es
          .map((e) => ({
            name: e.nombreEquipo,
            g: ms
              .filter((partido) => partido.estado === 'finalizado')
              .reduce(
                (n, partido) =>
                  n +
                  (partido.localRegistrationId === e.id
                    ? partido.golesLocal
                    : partido.visitanteRegistrationId === e.id
                      ? partido.golesVisitante
                      : 0),
                0
              ),
          }))
          .sort((a, b) => b.g - a.g)[0]?.name
      : '—';

  return (
    <View style={s.root}>
      <Stack.Screen
        options={{
          title: 'Competición',
          headerShown: true,
          headerTransparent: false,
          headerStyle: {
            backgroundColor: '#101411',
          },
          headerTintColor: '#b9ef42',
          headerTitleStyle: {
            color: '#f0f4ed',
            fontWeight: 'bold',
          },
          headerShadowVisible: false,
        }}
      />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          {
            paddingBottom: Math.max(
              insets.bottom + 24,
              40
            ),
          },
        ]}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        {/* ENCABEZADO */}

        <View style={s.hero}>
          <Text style={s.eyebrow}>
            PELOTAYA · COMPETICIÓN
          </Text>

          <Text style={s.heroTitle}>
            Vive la competición
          </Text>

          <Text style={s.subtitle}>
            Gestiona torneos, partidos y resultados.
            Consulta tu rendimiento deportivo.
          </Text>

          <View style={s.statusBadge}>
            <Text style={s.statusText}>
              {owner
                ? 'MODO ORGANIZADOR'
                : 'MODO PELOTERO'}
            </Text>
          </View>
        </View>

        {busy && (
          <View style={s.loading}>
            <ActivityIndicator color="#b9ef42" />
            <Text style={s.muted}>
              Actualizando información...
            </Text>
          </View>
        )}

        {errorMessage()}

        {/* ACCESOS RÁPIDOS */}

        <Text style={s.sectionTitle}>
          Explora la competición
        </Text>

        <View style={s.quickGrid}>
          {pages.map((page) => (
            <Pressable
              key={page.route}
              style={({ pressed }) => [
                s.quickCard,
                pressed && s.pressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/competicion/' + page.route,
                  params: { tid },
                } as never)
              }
            >
              <Text style={s.quickIcon}>
                {page.icon}
              </Text>

              <Text style={s.quickLabel}>
                {page.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {!repo ? (
          <View style={s.card}>
            {txt('Inicia sesión para continuar.')}
          </View>
        ) : (
          <>
            {!owner && (
              <View style={s.notice}>
                <Text style={s.noticeText}>
                  Activa el rol organizador autorizado
                  para gestionar tu torneo.
                </Text>
              </View>
            )}

            {/* SELECCIÓN DE TORNEO */}

            <Text style={s.sectionTitle}>
              Torneos disponibles
            </Text>

            {!ts.length && (
              <View style={s.card}>
                {txt(
                  'No hay torneos publicados. Crea y publica uno desde Torneos.'
                )}
              </View>
            )}

            {ts.map((torneo) => (
              <Pressable
                key={torneo.id}
                style={[
                  s.tournamentOption,
                  tid === torneo.id &&
                    s.tournamentSelected,
                ]}
                onPress={() => {
                  TI(torneo.id);
                  MI('');
                  A('');
                  ERR('');
                }}
              >
                <Text style={s.tournamentName}>
                  🏆 {torneo.nombre}
                </Text>

                <Text style={s.muted}>
                  {estadoLegible(torneo.estado)}
                </Text>

                {tid === torneo.id && (
                  <Text style={s.selectedText}>
                    Torneo seleccionado
                  </Text>
                )}
              </Pressable>
            ))}

            {/* INFORMACIÓN DEL TORNEO */}

            {t && (
              <View style={s.card}>
                <Text style={s.eyebrow}>
                  TORNEO ACTUAL
                </Text>

                <Text style={s.title}>
                  {t.nombre}
                </Text>

                <View style={s.statusBadge}>
                  <Text style={s.statusText}>
                    {estadoLegible(t.estado)}
                  </Text>
                </View>

                <View style={s.metricsRow}>
                  {metric('Equipos', es.length)}
                  {metric(
                    'Jugadores',
                    es.reduce(
                      (total, e) =>
                        total + e.jugadores.length,
                      0
                    )
                  )}
                </View>

                <Text style={s.heading}>
                  Equipos participantes
                </Text>

                {es.map((e) => (
                  <View
                    key={e.id}
                    style={s.teamRow}
                  >
                    <View style={s.teamAvatar}>
                      <Text style={s.teamInitials}>
                        {e.nombreEquipo
                          .replace(/^QA\s*-\s*/i, '')
                          .slice(0, 2)
                          .toUpperCase()}
                      </Text>
                    </View>

                    <View style={s.flex}>
                      <Text style={s.teamName}>
                        {e.nombreEquipo}
                      </Text>

                      <Text style={s.muted}>
                        {e.jugadores.length} jugadores
                      </Text>
                    </View>

                    <Text style={s.check}>✓</Text>
                  </View>
                ))}

                {owner &&
                  t.estado === 'inscripciones_cerradas' &&
                  btn(
                    'Sortear llaves',
                    () =>
                      act(() =>
                        repo.generarLlaves(t.id)
                      )
                  )}

                {owner &&
                  t.estado === 'llaves_generadas' &&
                  btn(
                    'Iniciar torneo',
                    () =>
                      act(() =>
                        repo.iniciarTorneo(t.id)
                      )
                  )}

                {/* LLAVES Y PARTIDOS */}

                {rondas.length > 0 && (
                  <Text style={s.sectionTitle}>
                    Llaves y partidos
                  </Text>
                )}

                {rondas.map((ronda) => (
                  <View
                    key={ronda}
                    style={s.round}
                  >
                    <Text style={s.roundTitle}>
                      {nombreRonda(ronda)}
                    </Text>

                    {ms
                      .filter(
                        (partido) =>
                          partido.ronda === ronda
                      )
                      .map((partido) => (
                        <Pressable
                          key={partido.id}
                          style={[
                            s.matchCard,
                            mid === partido.id &&
                              s.matchSelected,
                          ]}
                          onPress={() => {
                            MI(partido.id);
                            A('');
                            PL('');
                            PV('');
                            ERR('');
                          }}
                        >
                          <Text style={s.matchStatus}>
                            {estadoLegible(
                              partido.estado
                            )}
                          </Text>

                          <View style={s.scoreRow}>
                            <Text style={s.matchTeam}>
                              {name(
                                partido.localRegistrationId
                              )}
                            </Text>

                            <Text style={s.score}>
                              {partido.golesLocal}
                              {' - '}
                              {partido.golesVisitante}
                            </Text>

                            <Text style={s.matchTeam}>
                              {name(
                                partido.visitanteRegistrationId
                              )}
                            </Text>
                          </View>

                          <Text style={s.matchLink}>
                            Ver partido →
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                ))}
              </View>
            )}

            {/* DETALLE DEL PARTIDO */}

            {m && (
              <View style={s.card}>
                <Text style={s.eyebrow}>
                  DETALLE DEL PARTIDO
                </Text>

                <View style={s.scoreboard}>
                  <Text style={s.scoreTeam}>
                    {name(m.localRegistrationId)}
                  </Text>

                  <Text style={s.bigScore}>
                    {m.golesLocal} : {m.golesVisitante}
                  </Text>

                  <Text style={s.scoreTeam}>
                    {name(m.visitanteRegistrationId)}
                  </Text>

                  <Text style={s.matchStatus}>
                    {estadoLegible(m.estado)}
                  </Text>
                </View>

                {btn(
                  'Volver a llaves',
                  () => MI(''),
                  'volver-llaves',
                  'secondary'
                )}

                {txt(
                  'Árbitro: ' +
                    (m.arbitroId ?? 'Sin asignar')
                )}

                {owner && m.estado === 'pendiente' && (
                  <>
                    {input(
                      ref,
                      R,
                      'ID del árbitro'
                    )}

                    {btn(
                      'Asignar árbitro',
                      () =>
                        act(() =>
                          repo.asignarArbitro(m.id, ref)
                        ),
                      'asignar-arbitro',
                      'secondary'
                    )}
                  </>
                )}

                {can &&
                  m.estado === 'pendiente' &&
                  btn(
                    'Iniciar partido',
                    () =>
                      act(() =>
                        repo.iniciarPartido(m.id)
                      )
                  )}

                {can && m.estado === 'en_juego' && (
                  <>
                    <Text style={s.heading}>
                      Registrar eventos
                    </Text>

                    <Text style={s.muted}>
                      Minuto del partido
                    </Text>

                    {input(
                      minute,
                      Min,
                      'Minuto',
                      true
                    )}

                    <View style={s.notice}>
                      <Text style={s.noticeText}>
                        Para registrar una asistencia,
                        selecciona un jugador del mismo
                        equipo que el goleador.
                      </Text>
                    </View>

                    {assist !== '' && (
                      <Text style={s.selectedText}>
                        Asistidor:{' '}
                        {
                          players.find(
                            (p) => p.id === assist
                          )?.nombre
                        }
                      </Text>
                    )}

                    {btn(
                      'Sin asistencia',
                      () => A(''),
                      'sin-asistencia',
                      'secondary'
                    )}

                    {players.map((p) => {
                      const participo = ps.some(
                        (q) =>
                          q.registrationPlayerId === p.id &&
                          q.participo
                      );

                      return (
                        <View
                          key={p.id}
                          style={s.playerCard}
                        >
                          <View style={s.teamRow}>
                            <View style={s.teamAvatar}>
                              <Text
                                style={s.teamInitials}
                              >
                                {p.dorsal}
                              </Text>
                            </View>

                            <View style={s.flex}>
                              <Text style={s.teamName}>
                                {p.nombre}
                              </Text>

                              <Text style={s.muted}>
                                {name(p.registrationId)}
                              </Text>

                              <Text style={s.muted}>
                                {p.userId === usuario?.id
                                  ? 'Tu cuenta'
                                  : p.userId
                                    ? 'Jugador registrado'
                                    : 'Jugador invitado'}
                              </Text>
                            </View>
                          </View>

                          {participo && (
                            <Text
                              style={s.selectedText}
                            >
                              ✓ Participación registrada
                            </Text>
                          )}

                          {btn(
                            participo
                              ? 'Quitar participación'
                              : 'Marcar participación',
                            () =>
                              act(() =>
                                repo.registrarParticipacion(
                                  m.id,
                                  p.id,
                                  !participo
                                )
                              ),
                            `participacion-${p.id}`,
                            'secondary'
                          )}

                          {btn(
                            assist === p.id
                              ? 'Asistidor seleccionado ✓'
                              : 'Seleccionar asistidor',
                            () => A(p.id),
                            `asistencia-${p.id}`,
                            assist === p.id
                              ? 'primary'
                              : 'secondary'
                          )}

                          {(
                            [
                              'gol',
                              'tarjeta_amarilla',
                              'tarjeta_roja',
                            ] as TipoEventoPartido[]
                          ).map((tipo) =>
                            btn(
                              tipo === 'gol'
                                ? '⚽ Registrar gol'
                                : tipo === 'tarjeta_amarilla'
                                  ? '🟨 Tarjeta amarilla'
                                  : '🟥 Tarjeta roja',
                              () =>
                                act(() =>
                                  repo.registrarEvento({
                                    matchId: m.id,
                                    registrationPlayerId:
                                      p.id,
                                    registrationId:
                                      p.registrationId,
                                    tipo,
                                    minuto: Number(minute),
                                    asistidorRegistrationPlayerId:
                                      tipo === 'gol'
                                        ? assist || null
                                        : null,
                                    registradoPor:
                                      usuario!.id,
                                  })
                                ),
                              `${p.id}-${tipo}`,
                              tipo === 'tarjeta_roja'
                                ? 'danger'
                                : tipo === 'gol'
                                  ? 'primary'
                                  : 'secondary'
                            )
                          )}
                        </View>
                      );
                    })}

                    {m.golesLocal ===
                      m.golesVisitante && (
                      <View style={s.notice}>
                        <Text style={s.heading}>
                          Definición por penales
                        </Text>

                        {input(
                          pl,
                          PL,
                          'Penales local',
                          true
                        )}

                        {input(
                          pv,
                          PV,
                          'Penales visitante',
                          true
                        )}
                      </View>
                    )}

                    {errorMessage()}

                    {btn(
                      'Finalizar partido',
                      () =>
                        act(() =>
                          repo.finalizarPartido(
                            m.id,
                            m.golesLocal ===
                              m.golesVisitante
                              ? {
                                  local: pl.trim()
                                    ? Number(pl)
                                    : NaN,
                                  visitante: pv.trim()
                                    ? Number(pv)
                                    : NaN,
                                }
                              : undefined
                          )
                        )
                    )}
                  </>
                )}

                {/* EVENTOS REGISTRADOS */}

                <Text style={s.heading}>
                  Eventos del partido
                </Text>

                {!ev.length && (
                  <Text style={s.muted}>
                    Todavía no hay eventos registrados.
                  </Text>
                )}

                {ev.map((e) => (
                  <View
                    key={e.id}
                    style={s.eventCard}
                  >
                    <Text style={s.eventMinute}>
                      {e.minuto}'
                    </Text>

                    <Text style={s.teamName}>
                      {EVENTOS[e.tipo] ?? e.tipo}
                    </Text>

                    <Text style={s.muted}>
                      {players.find(
                        (p) =>
                          p.id === e.registrationPlayerId
                      )?.nombre ?? 'Jugador'}
                    </Text>

                    {can &&
                      m.estado === 'en_juego' &&
                      btn(
                        'Eliminar evento',
                        () =>
                          act(() =>
                            repo.eliminarEvento(e.id)
                          ),
                        e.id,
                        'danger'
                      )}
                  </View>
                ))}
              </View>
            )}

            {/* ESTADÍSTICAS */}

            {st && (
              <View style={s.card}>
                <Text style={s.eyebrow}>
                  RESUMEN DEL TORNEO
                </Text>

                <Text style={s.title}>
                  Estadísticas
                </Text>

                <View style={s.metricsRow}>
                  {metric('Equipos', st.equipos)}
                  {metric('Jugadores', st.jugadores)}
                </View>

                <View style={s.metricsRow}>
                  {metric(
                    'Partidos jugados',
                    st.partidosJugados
                  )}

                  {metric(
                    'Pendientes',
                    st.partidosTotales -
                      st.partidosJugados
                  )}
                </View>

                <View style={s.metricsRow}>
                  {metric('Goles', st.golesTotales)}

                  {metric(
                    'Promedio de goles',
                    st.promedioGoles.toFixed(2)
                  )}
                </View>

                <View style={s.metricsRow}>
                  {metric(
                    'Amarillas',
                    st.tarjetasAmarillas
                  )}

                  {metric(
                    'Rojas',
                    st.tarjetasRojas
                  )}
                </View>

                <View style={s.championCard}>
                  <Text style={s.trophy}>🏆</Text>

                  <Text style={s.eyebrow}>
                    CAMPEÓN
                  </Text>

                  <Text style={s.championName}>
                    {name(st.campeonRegistrationId)}
                  </Text>

                  <Text style={s.muted}>
                    Subcampeón:{' '}
                    {name(st.subcampeonRegistrationId)}
                  </Text>
                </View>

                <Text style={s.heading}>
                  Equipo más goleador
                </Text>

                {txt(equipoMasGoleador ?? '—')}

                {(
                  [
                    'goleadores',
                    'asistidores',
                    'rankingMvp',
                  ] as const
                ).map((k) => {
                  const ranking = st[k].filter(
                    (p) => p.partidos > 0
                  );

                  return (
                    <View
                      key={k}
                      style={s.rankingBlock}
                    >
                      <Text style={s.heading}>
                        {k === 'goleadores'
                          ? '⚽ Goleadores'
                          : k === 'asistidores'
                            ? '🎯 Asistidores'
                            : '⭐ Ranking MVP'}
                      </Text>

                      {!ranking.length && (
                        <Text style={s.muted}>
                          Sin resultados registrados.
                        </Text>
                      )}

                      {ranking.map((p, index) => (
                        <View
                          key={p.playerId}
                          style={s.rankingRow}
                        >
                          <Text style={s.rankingPosition}>
                            {index + 1}
                          </Text>

                          <Text style={s.rankingName}>
                            {p.nombre}
                          </Text>

                          <Text style={s.rankingValue}>
                            {k === 'goleadores'
                              ? p.goles
                              : k === 'asistidores'
                                ? p.asistencias
                                : p.puntosMvp}
                          </Text>
                        </View>
                      ))}
                    </View>
                  );
                })}
              </View>
            )}

            {/* RENDIMIENTO PERSONAL */}

            {profile && (
              <View style={s.card}>
                <Text style={s.eyebrow}>
                  PERFIL DEPORTIVO
                </Text>

                <Text style={s.title}>
                  Mi historial deportivo
                </Text>

                <View style={s.eloCard}>
                  <Text style={s.muted}>
                    PUNTUACIÓN ELO
                  </Text>

                  <Text style={s.eloValue}>
                    {profile.elo}
                  </Text>

                  <Text style={s.eloRank}>
                    {rank(profile.elo)}
                  </Text>
                </View>

                <View style={s.metricsRow}>
                  {metric(
                    'Partidos',
                    profile.partidos
                  )}

                  {metric('Goles', profile.goles)}

                  {metric('Títulos', profile.titulos)}
                </View>

                <Text style={s.heading}>
                  Historial ELO
                </Text>

                {!elo.length && (
                  <Text style={s.muted}>
                    Sin movimientos registrados.
                  </Text>
                )}

                {elo.map((e) => (
                  <View
                    key={e.id}
                    style={s.rankingRow}
                  >
                    <Text style={s.text}>
                      {e.eloAnterior} → {e.eloNuevo}
                    </Text>

                    <Text
                      style={[
                        s.rankingValue,
                        e.variacion < 0 &&
                          s.negativeValue,
                      ]}
                    >
                      {e.variacion > 0 ? '+' : ''}
                      {e.variacion}
                    </Text>
                  </View>
                ))}

                <Text style={s.heading}>
                  Mis insignias
                </Text>

                {!badges.length && (
                  <Text style={s.muted}>
                    Todavía no tienes insignias.
                  </Text>
                )}

                {badges.map((b) => (
                  <View
                    key={b.id}
                    style={s.badgeCard}
                  >
                    <Text style={s.teamName}>
                      🏆 {b.nombre}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {btn(
              'Actualizar información',
              () => act(refresh),
              'actualizar',
              'secondary'
            )}
          </>
        )}

        <Text style={s.footer}>
          PELOTAYA · Competición oficial
        </Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#101411',
  },

  scroll: {
    flex: 1,
    minHeight: 0,
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: 18,
    paddingTop: 20,
    gap: 16,
  },

  flex: {
    flex: 1,
  },

  hero: {
    backgroundColor: '#23371e',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#405b32',
    padding: 22,
    gap: 12,
  },

  eyebrow: {
    color: '#b9ef42',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  heroTitle: {
    color: '#f5f8f1',
    fontSize: 30,
    fontWeight: '900',
  },

  subtitle: {
    color: '#bdc9b7',
    fontSize: 15,
    lineHeight: 23,
  },

  sectionTitle: {
    color: '#f0f4ed',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 6,
  },

  title: {
    color: '#b9ef42',
    fontSize: 24,
    fontWeight: '800',
  },

  heading: {
    color: '#f0f4ed',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 8,
  },

  text: {
    color: '#f0f4ed',
    fontSize: 15,
    lineHeight: 22,
  },

  muted: {
    color: '#9ba897',
    fontSize: 13,
    lineHeight: 19,
  },

  card: {
    backgroundColor: '#19231b',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#344235',
    gap: 14,
  },

  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#344e24',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },

  statusText: {
    color: '#b9ef42',
    fontSize: 12,
    fontWeight: '800',
  },

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  quickCard: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 88,
    backgroundColor: '#19231b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#344235',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    gap: 8,
  },

  quickIcon: {
    fontSize: 25,
  },

  quickLabel: {
    color: '#f0f4ed',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },

  tournamentOption: {
    backgroundColor: '#19231b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#344235',
    padding: 16,
    gap: 6,
  },

  tournamentSelected: {
    backgroundColor: '#253a20',
    borderColor: '#b9ef42',
  },

  tournamentName: {
    color: '#f0f4ed',
    fontSize: 17,
    fontWeight: '800',
  },

  selectedText: {
    color: '#b9ef42',
    fontSize: 13,
    fontWeight: '700',
  },

  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  metric: {
    flex: 1,
    backgroundColor: '#101811',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },

  metricValue: {
    color: '#b9ef42',
    fontSize: 26,
    fontWeight: '900',
  },

  metricLabel: {
    color: '#a7b3a2',
    fontSize: 12,
    textAlign: 'center',
  },

  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  teamAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#344e24',
    alignItems: 'center',
    justifyContent: 'center',
  },

  teamInitials: {
    color: '#b9ef42',
    fontSize: 18,
    fontWeight: '900',
  },

  teamName: {
    color: '#f0f4ed',
    fontSize: 15,
    fontWeight: '700',
  },

  check: {
    color: '#b9ef42',
    fontSize: 20,
    fontWeight: '800',
  },

  btn: {
    minHeight: 48,
    backgroundColor: '#b9ef42',
    borderRadius: 24,
    paddingVertical: 13,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },

  btnSecondary: {
    backgroundColor: '#29332b',
    borderWidth: 1,
    borderColor: '#405044',
  },

  btnDanger: {
    backgroundColor: '#4c2525',
    borderWidth: 1,
    borderColor: '#793b3b',
  },

  bt: {
    color: '#15200a',
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'center',
  },

  btSecondary: {
    color: '#f0f4ed',
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  round: {
    gap: 10,
  },

  roundTitle: {
    color: '#b9ef42',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
  },

  matchCard: {
    backgroundColor: '#101811',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#344235',
    padding: 14,
    gap: 12,
  },

  matchSelected: {
    borderColor: '#b9ef42',
  },

  matchStatus: {
    color: '#e5c653',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },

  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  matchTeam: {
    flex: 1,
    color: '#f0f4ed',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  score: {
    color: '#b9ef42',
    fontSize: 24,
    fontWeight: '900',
  },

  matchLink: {
    color: '#b9ef42',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  scoreboard: {
    backgroundColor: '#101811',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },

  scoreTeam: {
    color: '#f0f4ed',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },

  bigScore: {
    color: '#b9ef42',
    fontSize: 48,
    fontWeight: '900',
  },

  playerCard: {
    backgroundColor: '#101811',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#344235',
    padding: 14,
    gap: 10,
  },

  input: {
    minHeight: 48,
    color: '#f0f4ed',
    backgroundColor: '#101811',
    borderColor: '#405044',
    borderWidth: 1,
    padding: 13,
    borderRadius: 12,
    fontSize: 15,
  },

  notice: {
    backgroundColor: '#29341d',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },

  noticeText: {
    color: '#e5c653',
    fontSize: 13,
    lineHeight: 20,
  },

  eventCard: {
    backgroundColor: '#101811',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },

  eventMinute: {
    color: '#b9ef42',
    fontSize: 15,
    fontWeight: '800',
  },

  championCard: {
    backgroundColor: '#293e21',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#486338',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },

  trophy: {
    fontSize: 48,
  },

  championName: {
    color: '#b9ef42',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
  },

  rankingBlock: {
    gap: 10,
  },

  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#101811',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },

  rankingPosition: {
    color: '#b9ef42',
    fontSize: 16,
    fontWeight: '900',
  },

  rankingName: {
    flex: 1,
    color: '#f0f4ed',
    fontSize: 14,
    fontWeight: '600',
  },

  rankingValue: {
    color: '#b9ef42',
    fontSize: 17,
    fontWeight: '800',
  },

  negativeValue: {
    color: '#ff8585',
  },

  eloCard: {
    backgroundColor: '#293e21',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },

  eloValue: {
    color: '#b9ef42',
    fontSize: 48,
    fontWeight: '900',
  },

  eloRank: {
    color: '#e5c653',
    fontSize: 18,
    fontWeight: '800',
  },

  badgeCard: {
    backgroundColor: '#101811',
    borderRadius: 12,
    padding: 14,
  },

  errorBox: {
    backgroundColor: '#402424',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#743b3b',
    padding: 16,
  },

  errorText: {
    color: '#ff9999',
    fontSize: 14,
    lineHeight: 21,
  },

  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 12,
  },

  footer: {
    color: '#74816f',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 10,
  },
});