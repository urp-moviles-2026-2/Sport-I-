import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
  type Href,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import type {
  EquipoDetalle,
  Torneo,
  ID,
  InscripcionDetalle,
} from '@/contracts/pelotaya';

import { useTorneosRepository } from '../repository';

import { useEquiposRepository } from '@/features/equipos/repository';

type Seleccion = 'titular' | 'suplente';

export default function InscribirEquipoScreen() {
  const router = useRouter();

  const { id } =
    useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useTorneosRepository();

  const {
    repository: equiposRepository,
    listo: equiposListos,
    cargando: cargandoEquipos,
    error: errorEquipos,
  } = useEquiposRepository();

  const [torneo, setTorneo] =
    useState<Torneo | null>(null);

  const [equipos, setEquipos] =
    useState<EquipoDetalle[]>([]);

  const [inscripciones, setInscripciones] =
    useState<InscripcionDetalle[]>([]);

  const [teamId, setTeamId] =
    useState<ID | null>(null);

  const [seleccion, setSeleccion] =
    useState<Record<ID, Seleccion>>({});

  const [confirmados, setConfirmados] =
    useState(0);

  const [ocupado, setOcupado] =
    useState(false);

  const [cargandoDatos, setCargandoDatos] =
    useState(true);

  const [error, setError] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [intento, setIntento] = useState(0);

  const bloqueo = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setTorneo(null);
      setEquipos([]);
      setInscripciones([]);
      setTeamId(null);
      setSeleccion({});
      setConfirmados(0);
      setError('');

      if (
        !listo ||
        !equiposListos ||
        !userId ||
        !id
      ) {
        setCargandoDatos(false);
        return;
      }

      const tournamentId = id;
      const usuarioId = userId;

      setCargandoDatos(true);

      async function cargar() {
        try {
          const datos =
            await repository.obtenerTorneo(
              tournamentId
            );

          if (
            datos.estado !==
              'inscripciones_abiertas' ||
            new Date(
              datos.cierreInscripciones
            ).getTime() <= Date.now()
          ) {
            throw new Error(
              'Las inscripciones ya no están abiertas.'
            );
          }

          const [
            misEquipos,
            solicitudes,
            aprobados,
          ] = await Promise.all([
            equiposRepository.listarMisEquipos(
              usuarioId
            ),
            repository.listarInscripciones(
              tournamentId
            ),
            repository.obtenerEquiposConfirmados(
              tournamentId
            ),
          ]);

          if (!activo) return;

          setTorneo(datos);
          setInscripciones(solicitudes);
          setConfirmados(aprobados.length);

          setEquipos(
            misEquipos.filter(
              (equipo) =>
                equipo.capitanId === usuarioId &&
                equipo.modalidad === datos.modalidad
            )
          );
        } catch (e: unknown) {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudo cargar la inscripción.'
            );
          }
        } finally {
          if (activo) {
            setCargandoDatos(false);
          }
        }
      }

      void cargar();

      return () => {
        activo = false;
      };
    }, [
      repository,
      equiposRepository,
      listo,
      equiposListos,
      userId,
      id,
      intento,
    ])
  );

  const equipo = equipos.find(
    (item) => item.id === teamId
  );

  const integrantes =
    equipo?.integrantes.filter(
      (item) => item.activo
    ) ?? [];

  const titulares = Object.values(
    seleccion
  ).filter(
    (item) => item === 'titular'
  ).length;

  const suplentes = Object.values(
    seleccion
  ).filter(
    (item) => item === 'suplente'
  ).length;

  function yaInscrito(equipoId: ID) {
    return inscripciones.some(
      (item) =>
        item.teamId === equipoId &&
        item.estado !== 'rechazada'
    );
  }

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else if (id) {
      router.replace(
        `/explorar-torneos/${encodeURIComponent(id)}` as Href
      );
    } else {
      router.replace(
        '/explorar-torneos' as Href
      );
    }
  }

  function seleccionarEquipo(
    equipoSeleccionado: EquipoDetalle
  ) {
    if (ocupado || bloqueo.current) return;

    if (yaInscrito(equipoSeleccionado.id)) {
      return;
    }

    setTeamId(equipoSeleccionado.id);
    setConfirmar(false);
    const elegidos: Record<ID, Seleccion> = {};
    if (torneo) [...equipoSeleccionado.integrantes].filter(p=>p.activo).sort((a,b)=>a.dorsal-b.dorsal).slice(0,torneo.modalidad).forEach(p=>{elegidos[p.playerId]='titular';});
    setSeleccion(elegidos);
    setError('');
  }

  function cambiarSeleccion(
    playerId: ID,
    tipo: Seleccion
  ) {
    if (
      !torneo ||
      ocupado ||
      bloqueo.current
    ) {
      return;
    }

    const actual = seleccion[playerId];

    const nueva = { ...seleccion };

    if (actual === tipo) {
      delete nueva[playerId];
      setSeleccion(nueva);
      setError('');
      return;
    }

    if (
      tipo === 'titular' &&
      titulares >= torneo.modalidad
    ) {
      setError(
        `Solo puedes seleccionar ${torneo.modalidad} titulares.`
      );
      return;
    }

    if (
      tipo === 'suplente' &&
      suplentes >= torneo.maxSuplentes
    ) {
      setError(
        `Solo puedes seleccionar ${torneo.maxSuplentes} suplentes.`
      );
      return;
    }

    nueva[playerId] = tipo;

    setSeleccion(nueva);
    setError('');
  }

  function seleccionarTitulares() {
    if (
      !torneo ||
      ocupado ||
      bloqueo.current
    ) {
      return;
    }

    if (
      integrantes.length < torneo.modalidad
    ) {
      setError(
        'Tu equipo no tiene suficientes jugadores activos.'
      );
      return;
    }

    const nueva: Record<ID, Seleccion> = {};

    [...integrantes]
      .sort((a, b) => a.dorsal - b.dorsal)
      .slice(0, torneo.modalidad)
      .forEach((item) => {
        nueva[item.playerId] = 'titular';
      });

    setSeleccion(nueva);
    setError('');
  }

  async function guardarInscripcion() {
    if (
      bloqueo.current ||
      !torneo ||
      !equipo ||
      !listo
    ) {
      return;
    }

    bloqueo.current = true;
    setOcupado(true);
    setError('');

    try {
      await repository.inscribirEquipo(
        torneo.id,
        equipo.id,
        Object.entries(seleccion).map(
          ([playerId, tipo]) => ({
            playerId,
            esTitular: tipo === 'titular',
          })
        )
      );

      router.replace({pathname: '/mis-inscripciones', params: {enviada: torneo.nombre}});
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo inscribir al equipo.'
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function confirmarInscripcion() {
    if (
      !torneo ||
      !equipo ||
      ocupado ||
      bloqueo.current
    ) {
      return;
    }

    if (titulares !== torneo.modalidad) {
      setError(
        `Debes seleccionar exactamente ${torneo.modalidad} titulares.`
      );
      return;
    }

    if (suplentes > torneo.maxSuplentes) {
      setError(
        'Superaste el máximo de suplentes.'
      );
      return;
    }

    setConfirmar(true);
  }

  if (
    cargando ||
    cargandoEquipos ||
    cargandoDatos
  ) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Preparando inscripción...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (
    !listo ||
    !equiposListos ||
    !torneo
  ) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Inscribir equipo
          </Text>

          <Text style={local.error}>
            {errorSesion ||
              errorEquipos ||
              error ||
              'No se pudo acceder a la inscripción.'}
          </Text>

          {listo && equiposListos && id && (
            <PrimaryButton
              label="Reintentar"
              onPress={() =>
                setIntento((v) => v + 1)
              }
            />
          )}

          <PrimaryButton
            label="Volver"
            variant="secondary"
            onPress={volver}
          />
        </View>
      </SafeAreaView>
    );
  }

  const torneoLleno =
    confirmados >= torneo.maxEquipos;

  const puedeEnviar =
    Boolean(equipo) &&
    titulares === torneo.modalidad &&
    suplentes <= torneo.maxSuplentes &&
    !torneoLleno &&
    !ocupado;

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          local.content,
        ]}
      >
        <PrimaryButton
          label="‹ Volver"
          variant="secondary"
          disabled={ocupado}
          onPress={volver}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · INSCRIPCIÓN
        </Text>

        <Text style={local.title}>
          Inscribir equipo
        </Text>

        <View style={local.hero}>
          <Text style={local.green}>
            🏆 FÚTBOL {torneo.modalidad}
          </Text>

          <Text style={local.heading}>
            {torneo.nombre}
          </Text>

          <Text style={local.muted}>
            {torneo.distrito}
          </Text>

          <Text style={local.price}>
            {torneo.precioInscripcion === 0
              ? 'Gratis'
              : `S/ ${torneo.precioInscripcion.toFixed(2)}`}
          </Text>

          <Text style={local.muted}>
            Precio informativo por equipo.
          </Text>
        </View>

        {torneoLleno && (
          <View style={local.card}>
            <Text style={local.warning}>
              El torneo alcanzó su capacidad máxima.
            </Text>
          </View>
        )}

        <Text style={local.step}>
          PASO 01
        </Text>

        <Text style={s.heading}>
          Selecciona tu equipo
        </Text>

        <Text style={s.subtitle}>
          Solo puedes inscribir equipos de fútbol
          {' '}{torneo.modalidad} de los que seas capitán.
        </Text>

        {equipos.length === 0 && (
          <View style={local.card}>
            <Text style={local.heading}>
              No tienes equipos compatibles
            </Text>

            <Text style={s.subtitle}>
              Crea un equipo de la modalidad requerida
              o solicita la capitanía de uno existente.
            </Text>

            <PrimaryButton
              label="Ir a mis equipos"
              onPress={() =>
                router.push('/equipos' as Href)
              }
            />
          </View>
        )}

        {equipos.map((item) => {
          const cantidad =
            item.integrantes.filter(
              (jugador) => jugador.activo
            ).length;

          const inscrito = yaInscrito(item.id);

          const insuficiente =
            cantidad < torneo.modalidad;

          const activo = teamId === item.id;

          return (
            <Pressable
              key={item.id}
              disabled={
                inscrito ||
                insuficiente ||
                torneoLleno ||
                ocupado
              }
              onPress={() =>
                seleccionarEquipo(item)
              }
              style={[
                local.team,
                activo && local.teamActive,
                (inscrito || insuficiente) &&
                  local.disabled,
              ]}
            >
              <View style={local.crest}>
                <Text style={local.green}>
                  {item.nombre
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={{ flex: 1, gap: 5 }}>
                <Text style={local.playerName}>
                  {item.nombre}
                </Text>

                <Text style={local.muted}>
                  Fútbol {item.modalidad}
                  {' · '}
                  {cantidad} jugadores
                </Text>

                {inscrito && (
                  <Text style={local.warning}>
                    Ya tiene una inscripción
                  </Text>
                )}

                {insuficiente && (
                  <Text style={local.warning}>
                    Faltan jugadores
                  </Text>
                )}
              </View>

              <Text style={local.green}>
                {activo ? '✓' : '○'}
              </Text>
            </Pressable>
          );
        })}

        {equipo && (
          <>
            <Text style={local.step}>
              PASO 02
            </Text>

            <Text style={s.heading}>
              Selecciona tu plantilla
            </Text>

            <View style={local.stats}>
              <View style={local.stat}>
                <Text style={local.number}>
                  {titulares}/{torneo.modalidad}
                </Text>

                <Text style={local.muted}>
                  Titulares
                </Text>
              </View>

              <View style={local.stat}>
                <Text style={local.number}>
                  {suplentes}/{torneo.maxSuplentes}
                </Text>

                <Text style={local.muted}>
                  Suplentes
                </Text>
              </View>
            </View>

            <PrimaryButton
              label="Seleccionar titulares automáticamente"
              variant="secondary"
              disabled={ocupado}
              onPress={seleccionarTitulares}
            />

            <PrimaryButton
              label="Limpiar selección"
              variant="secondary"
              disabled={ocupado}
              onPress={() => {
                setSeleccion({});
                setError('');
              }}
            />

            {[...integrantes]
              .sort((a, b) => a.dorsal - b.dorsal)
              .map((item) => {
                const tipo =
                  seleccion[item.playerId];

                return (
                  <View
                    key={item.id}
                    style={[
                      local.card,
                      tipo === 'titular' &&
                        local.selectedCard,
                    ]}
                  >
                    <View style={local.playerRow}>
                      <View style={local.dorsal}>
                        <Text style={local.number}>
                          {item.dorsal}
                        </Text>
                      </View>

                      <View
                        style={{ flex: 1, gap: 5 }}
                      >
                        <Text style={local.playerName}>
                          {item.jugador.nombre}
                        </Text>

                        <Text style={local.muted}>
                          {item.jugador.userId
                            ? 'Jugador registrado'
                            : 'Jugador invitado'}

                          {item.jugador.userId ===
                            equipo.capitanId &&
                            ' · Capitán'}
                        </Text>
                      </View>
                    </View>

                    <View style={local.options}>
                      {(
                        [
                          'titular',
                          'suplente',
                        ] as const
                      ).map((opcion) => (
                        <Pressable
                          key={opcion}
                          disabled={ocupado}
                          accessibilityRole="button"
                          accessibilityState={{
                            selected: tipo === opcion,
                          }}
                          onPress={() =>
                            cambiarSeleccion(
                              item.playerId,
                              opcion
                            )
                          }
                          style={[
                            local.option,
                            tipo === opcion &&
                              local.optionActive,
                          ]}
                        >
                          <Text
                            style={[
                              local.optionText,
                              tipo === opcion &&
                                local.optionTextActive,
                            ]}
                          >
                            {opcion === 'titular'
                              ? 'Titular'
                              : 'Suplente'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}

            <Text style={local.step}>
              PASO 03
            </Text>

            <Text style={s.heading}>
              Resumen de inscripción
            </Text>

            <View style={local.card}>
              <Text style={local.heading}>
                {equipo.nombre}
              </Text>

              <Text style={local.info}>
                Titulares: {titulares}
              </Text>

              <Text style={local.info}>
                Suplentes: {suplentes}
              </Text>

              <Text style={local.info}>
                Total: {titulares + suplentes} jugadores
              </Text>

              <Text style={local.warning}>
                La inscripción quedará pendiente
                hasta que el organizador la apruebe.
              </Text>

              <Text style={local.muted}>
                Los cambios posteriores en tu equipo
                no modificarán esta plantilla oficial.
              </Text>
            </View>
          </>
        )}

        {!!error && (
          <View style={local.errorBox}>
            <Text
              accessibilityRole="alert"
              style={local.error}
            >
              {error}
            </Text>
          </View>
        )}

        {equipo && confirmar && (
          <View style={local.card}>
            <Text style={local.heading}>Confirmar inscripción</Text>
            <Text style={local.muted}>{equipo.nombre} · {titulares} titulares · {suplentes} suplentes</Text>
            <Text style={local.muted}>Tu solicitud quedará pendiente de aprobación.</Text>
            <PrimaryButton label="Enviar inscripción" disabled={!puedeEnviar} onPress={() => {setConfirmar(false); void guardarInscripcion();}}/>
            <PrimaryButton label="Revisar plantilla" variant="secondary" onPress={() => setConfirmar(false)}/>
          </View>
        )}
        {equipo && !confirmar && (
          <PrimaryButton
            label={
              ocupado
                ? 'Enviando inscripción...'
                : 'Confirmar inscripción'
            }
            disabled={!puedeEnviar}
            onPress={confirmarInscripcion}
          />
        )}

        <PrimaryButton
          label="Cancelar"
          variant="secondary"
          disabled={ocupado}
          onPress={volver}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
  },
  hero: {
    backgroundColor: '#263D20',
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  muted: {
    color: '#94A398',
    fontSize: 13,
    lineHeight: 20,
  },
  price: {
    color: '#A3E635',
    fontSize: 28,
    fontWeight: '900',
  },
  step: {
    color: '#A3E635',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  team: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  teamActive: {
    borderColor: '#A3E635',
    backgroundColor: '#263D20',
  },
  disabled: {
    opacity: 0.6,
  },
  crest: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#304A20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    backgroundColor: '#19231B',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 5,
  },
  number: {
    color: '#A3E635',
    fontSize: 25,
    fontWeight: '900',
  },
  selectedCard: {
    borderColor: '#A3E635',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dorsal: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  options: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    flex: 1,
    backgroundColor: '#101510',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  optionActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  optionText: {
    color: '#94A398',
    fontWeight: '700',
  },
  optionTextActive: {
    color: '#101510',
  },
  info: {
    color: '#D5DFD7',
    fontSize: 15,
  },
  warning: {
    color: '#FBBF24',
    fontSize: 13,
    lineHeight: 20,
  },
  errorBox: {
    backgroundColor: '#301D1D',
    borderRadius: 12,
    padding: 16,
  },
  error: {
    color: '#F87171',
    lineHeight: 22,
  },
});