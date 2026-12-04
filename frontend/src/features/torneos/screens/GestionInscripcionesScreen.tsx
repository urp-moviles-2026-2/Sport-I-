import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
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
  Torneo,
  InscripcionDetalle,
  EstadoInscripcion,
} from '@/contracts/pelotaya';

import { useTorneosRepository } from '../repository';

type Filtro = 'todas' | EstadoInscripcion;

const ESTADOS: Record<EstadoInscripcion, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

const COLORES: Record<EstadoInscripcion, string> = {
  pendiente: '#FBBF24',
  aprobada: '#A3E635',
  rechazada: '#F87171',
};

export default function GestionInscripcionesScreen() {
  const router = useRouter();

  const { id } =
    useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneo, setTorneo] =
    useState<Torneo | null>(null);

  const [inscripciones, setInscripciones] =
    useState<InscripcionDetalle[]>([]);

  const [filtro, setFiltro] =
    useState<Filtro>('todas');

  const [expandido, setExpandido] =
    useState<string | null>(null);

  const [cargandoDatos, setCargandoDatos] =
    useState(true);

  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  const bloqueo = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setTorneo(null);
      setInscripciones([]);
      setError('');

      if (
        !listo ||
        !puedeOrganizar ||
        !userId ||
        !id
      ) {
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);

      async function cargar() {
        try {
          const datos =
            await repository.obtenerTorneo(id);

          if (datos.organizadorId !== userId) {
            throw new Error(
              'No eres el organizador de este torneo.'
            );
          }

          const solicitudes =
            await repository.listarInscripciones(id);

          if (activo) {
            setTorneo(datos);
            setInscripciones(solicitudes);
          }
        } catch (e: unknown) {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar las inscripciones.'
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
      listo,
      puedeOrganizar,
      userId,
      id,
      intento,
    ])
  );

  const pendientes = inscripciones.filter(
    (item) => item.estado === 'pendiente'
  ).length;

  const aprobadas = inscripciones.filter(
    (item) => item.estado === 'aprobada'
  ).length;

  const rechazadas = inscripciones.filter(
    (item) => item.estado === 'rechazada'
  ).length;

  const resultados = inscripciones.filter(
    (item) =>
      filtro === 'todas' ||
      item.estado === filtro
  );

  const filtros: {
    valor: Filtro;
    texto: string;
  }[] = [
    { valor: 'todas', texto: 'Todas' },
    { valor: 'pendiente', texto: 'Pendientes' },
    { valor: 'aprobada', texto: 'Aprobadas' },
    { valor: 'rechazada', texto: 'Rechazadas' },
  ];

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/gestion-torneos' as Href);
    }
  }

  function procesar(
    inscripcion: InscripcionDetalle,
    accion: 'aprobar' | 'rechazar'
  ) {
    if (
      bloqueo.current ||
      ocupado ||
      !torneo ||
      !listo ||
      !puedeOrganizar
    ) {
      return;
    }

    const aprobar = accion === 'aprobar';

    Alert.alert(
      aprobar
        ? 'Aprobar inscripción'
        : 'Rechazar inscripción',
      aprobar
        ? `¿Deseas confirmar la participación de ${inscripcion.nombreEquipo}?`
        : `¿Deseas rechazar la solicitud de ${inscripcion.nombreEquipo}?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: aprobar ? 'Aprobar' : 'Rechazar',
          style: aprobar ? 'default' : 'destructive',
          onPress: async () => {
            if (bloqueo.current) return;

            bloqueo.current = true;
            setOcupado(true);
            setError('');

            try {
              if (aprobar) {
                await repository.aprobarInscripcion(
                  inscripcion.id
                );
              } else {
                await repository.rechazarInscripcion(
                  inscripcion.id
                );
              }

              setIntento((v) => v + 1);

              Alert.alert(
                'Solicitud actualizada',
                aprobar
                  ? 'El equipo quedó confirmado en el torneo.'
                  : 'La inscripción fue rechazada.'
              );
            } catch (e: unknown) {
              setError(
                e instanceof Error
                  ? e.message
                  : 'No se pudo procesar la solicitud.'
              );
            } finally {
              bloqueo.current = false;
              setOcupado(false);
            }
          },
        },
      ]
    );
  }

  if (cargando || cargandoDatos) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Cargando inscripciones...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !puedeOrganizar || !torneo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Gestión de inscripciones
          </Text>

          <Text style={local.error}>
            {errorSesion ||
              error ||
              'No tienes acceso a esta competición.'}
          </Text>

          {listo && puedeOrganizar && id && (
            <PrimaryButton
              label="Reintentar"
              onPress={() => setIntento((v) => v + 1)}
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

  const puedeGestionar =
    (
      torneo.estado === 'inscripciones_abiertas' ||
      torneo.estado === 'inscripciones_cerradas'
    ) &&
    new Date(torneo.fechaInicio).getTime() >
      Date.now();

  const cupos = Math.max(
    0,
    torneo.maxEquipos - aprobadas
  );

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
          PELOTAYA · ORGANIZADOR
        </Text>

        <Text style={local.title}>
          Inscripciones
        </Text>

        <View style={local.hero}>
          <Text style={local.green}>
            FÚTBOL {torneo.modalidad}
          </Text>

          <Text style={local.heading}>
            {torneo.nombre}
          </Text>

          <Text style={local.muted}>
            {aprobadas}/{torneo.maxEquipos}
            {' equipos confirmados'}
          </Text>

          <View style={local.progress}>
            <View
              style={[
                local.progressFill,
                {
                  width: `${Math.min(
                    100,
                    (aprobadas / torneo.maxEquipos) * 100
                  )}%`,
                },
              ]}
            />
          </View>

          <Text style={local.green}>
            {cupos} cupos disponibles
          </Text>
        </View>

        <View style={local.stats}>
          {[
            {
              valor: pendientes,
              texto: 'Pendientes',
              color: '#FBBF24',
            },
            {
              valor: aprobadas,
              texto: 'Aprobadas',
              color: '#A3E635',
            },
            {
              valor: rechazadas,
              texto: 'Rechazadas',
              color: '#F87171',
            },
          ].map((item) => (
            <View
              key={item.texto}
              style={local.stat}
            >
              <Text
                style={[
                  local.number,
                  { color: item.color },
                ]}
              >
                {item.valor}
              </Text>

              <Text style={local.muted}>
                {item.texto}
              </Text>
            </View>
          ))}
        </View>

        {!puedeGestionar && (
          <View style={local.card}>
            <Text style={local.warning}>
              El torneo ya no permite modificar
              el estado de las inscripciones.
            </Text>
          </View>
        )}

        <View style={local.filters}>
          {filtros.map((item) => (
            <Pressable
              key={item.valor}
              onPress={() => setFiltro(item.valor)}
              style={[
                local.filter,
                filtro === item.valor &&
                  local.filterActive,
              ]}
            >
              <Text
                style={[
                  local.filterText,
                  filtro === item.valor &&
                    local.filterTextActive,
                ]}
              >
                {item.texto}
              </Text>
            </Pressable>
          ))}
        </View>

        {!!error && (
          <View style={local.errorBox}>
            <Text style={local.error}>
              {error}
            </Text>
          </View>
        )}

        {resultados.length === 0 && (
          <View style={local.empty}>
            <Text style={local.heading}>
              No hay solicitudes
            </Text>

            <Text style={local.muted}>
              No existen inscripciones para
              el filtro seleccionado.
            </Text>
          </View>
        )}

        {resultados.map((item) => {
          const titulares = item.jugadores.filter(
            (jugador) => jugador.esTitular
          );

          const suplentes = item.jugadores.filter(
            (jugador) => !jugador.esTitular
          );

          const mostrar =
            expandido === item.id;

          return (
            <View
              key={item.id}
              style={local.card}
            >
              <View style={local.teamHeader}>
                <View style={local.crest}>
                  <Text style={local.green}>
                    {item.nombreEquipo
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>

                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={local.heading}>
                    {item.nombreEquipo}
                  </Text>

                  <Text
                    style={{
                      color: COLORES[item.estado],
                      fontWeight: '800',
                    }}
                  >
                    ● {ESTADOS[item.estado]}
                  </Text>
                </View>
              </View>

              <Text style={local.muted}>
                Solicitud:{' '}
                {new Date(
                  item.fechaInscripcion
                ).toLocaleString('es-PE')}
              </Text>

              <Text style={local.info}>
                {titulares.length} titulares
                {' · '}
                {suplentes.length} suplentes
              </Text>

              <PrimaryButton
                label={
                  mostrar
                    ? 'Ocultar plantilla'
                    : 'Revisar plantilla'
                }
                variant="secondary"
                onPress={() =>
                  setExpandido(
                    mostrar ? null : item.id
                  )
                }
              />

              {mostrar && (
                <View style={local.roster}>
                  <Text style={local.green}>
                    TITULARES
                  </Text>

                  {titulares.map((jugador) => (
                    <View
                      key={jugador.id}
                      style={local.player}
                    >
                      <Text style={local.dorsal}>
                        {jugador.dorsal}
                      </Text>

                      <View style={{ flex: 1 }}>
                        <Text style={local.info}>
                          {jugador.nombre}
                        </Text>

                        <Text style={local.muted}>
                          {jugador.userId
                            ? 'Registrado'
                            : 'Invitado'}
                        </Text>
                      </View>
                    </View>
                  ))}

                  <Text style={local.green}>
                    SUPLENTES
                  </Text>

                  {suplentes.length === 0 && (
                    <Text style={local.muted}>
                      Sin suplentes.
                    </Text>
                  )}

                  {suplentes.map((jugador) => (
                    <View
                      key={jugador.id}
                      style={local.player}
                    >
                      <Text style={local.dorsal}>
                        {jugador.dorsal}
                      </Text>

                      <View style={{ flex: 1 }}>
                        <Text style={local.info}>
                          {jugador.nombre}
                        </Text>

                        <Text style={local.muted}>
                          {jugador.userId
                            ? 'Registrado'
                            : 'Invitado'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {item.estado === 'pendiente' &&
                puedeGestionar && (
                  <>
                    <PrimaryButton
                      label="✓ Aprobar inscripción"
                      disabled={
                        ocupado || cupos === 0
                      }
                      onPress={() =>
                        procesar(item, 'aprobar')
                      }
                    />

                    <Pressable
                      disabled={ocupado}
                      style={[
                        local.reject,
                        ocupado && { opacity: 0.5 },
                      ]}
                      onPress={() =>
                        procesar(item, 'rechazar')
                      }
                    >
                      <Text style={local.rejectText}>
                        Rechazar inscripción
                      </Text>
                    </Pressable>
                  </>
                )}
            </View>
          );
        })}

        <PrimaryButton
          label="Ver equipos confirmados"
          disabled={ocupado}
          onPress={() =>
            router.push(
              `/gestion-torneos/confirmados?id=${encodeURIComponent(
                torneo.id
              )}` as Href
            )
          }
        />

        <PrimaryButton
          label="Actualizar solicitudes"
          variant="secondary"
          disabled={ocupado}
          onPress={() => setIntento((v) => v + 1)}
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
    justifyContent: 'center',
    alignItems: 'center',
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
    gap: 12,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  muted: {
    color: '#94A398',
    fontSize: 12,
    lineHeight: 19,
  },
  progress: {
    height: 8,
    backgroundColor: '#304032',
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#A3E635',
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: '#19231B',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 6,
  },
  number: {
    fontSize: 27,
    fontWeight: '900',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filter: {
    backgroundColor: '#19231B',
    borderRadius: 10,
    padding: 12,
    flexGrow: 1,
    alignItems: 'center',
  },
  filterActive: {
    backgroundColor: '#A3E635',
  },
  filterText: {
    color: '#94A398',
    fontWeight: '700',
    fontSize: 12,
  },
  filterTextActive: {
    color: '#101510',
  },
  card: {
    backgroundColor: '#19231B',
    borderColor: '#304032',
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  crest: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#304A20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    color: '#D5DFD7',
    fontSize: 14,
  },
  roster: {
    backgroundColor: '#101510',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#304032',
    paddingBottom: 10,
  },
  dorsal: {
    color: '#A3E635',
    fontSize: 20,
    fontWeight: '900',
    width: 32,
    textAlign: 'center',
  },
  reject: {
    backgroundColor: '#301D1D',
    borderWidth: 1,
    borderColor: '#783535',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  rejectText: {
    color: '#F87171',
    fontWeight: '800',
  },
  warning: {
    color: '#FBBF24',
    lineHeight: 21,
  },
  errorBox: {
    backgroundColor: '#301D1D',
    padding: 16,
    borderRadius: 12,
  },
  error: {
    color: '#F87171',
    lineHeight: 21,
  },
  empty: {
    backgroundColor: '#19231B',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
});