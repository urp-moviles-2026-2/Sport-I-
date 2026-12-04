import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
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

import type { EquipoDetalle } from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

export default function DetalleEquipoScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useEquiposRepository();

  const [equipo, setEquipo] =
    useState<EquipoDetalle | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [cargandoEquipo, setCargandoEquipo] = useState(true);
  const [errorImagen, setErrorImagen] = useState(false);
  const [intento, setIntento] = useState(0);

  const bloqueo = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setEquipo(null);
      setError(null);
      setErrorImagen(false);

      if (!listo || !id) {
        setCargandoEquipo(false);
        return;
      }

      setCargandoEquipo(true);

      repository
        .obtenerEquipo(id)
        .then((datos) => {
          if (activo) {
            setEquipo(datos);
          }
        })
        .catch((e: unknown) => {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudo cargar el equipo.'
            );
          }
        })
        .finally(() => {
          if (activo) {
            setCargandoEquipo(false);
          }
        });

      return () => {
        activo = false;
      };
    }, [repository, listo, id, intento])
  );

  const esCapitan = Boolean(
    listo && equipo && equipo.capitanId === userId
  );

  const perteneceAlEquipo = Boolean(
    userId &&
      equipo?.integrantes.some(
        (item) =>
          item.activo &&
          item.jugador.userId === userId
      )
  );

  const integrantes =
    equipo?.integrantes.filter((item) => item.activo) ?? [];

  const capitan = integrantes.find(
    (item) =>
      item.jugador.userId === equipo?.capitanId
  );

  const registrados = integrantes.filter(
    (item) => item.jugador.userId !== null
  ).length;

  const invitados = integrantes.length - registrados;

  const faltantes = Math.max(
    0,
    (equipo?.modalidad ?? 0) - integrantes.length
  );

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/equipos' as Href);
    }
  }

  function navegar(
    pantalla:
      | 'agregar-jugador'
      | 'invitaciones'
      | 'editar'
      | 'capitania'
  ) {
    if (!equipo || ocupado) return;

    router.push(
      `/equipos/${pantalla}?id=${encodeURIComponent(
        equipo.id
      )}` as Href
    );
  }

  function expulsar(
    integranteId: string,
    nombre: string
  ) {
    if (!equipo || !esCapitan || bloqueo.current) {
      return;
    }

    const teamId = equipo.id;

    Alert.alert(
      'Expulsar jugador',
      `¿Deseas retirar a ${nombre} del equipo? Su historial deportivo se conservará.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Expulsar',
          style: 'destructive',
          onPress: async () => {
            if (bloqueo.current) return;

            bloqueo.current = true;
            setOcupado(true);

            try {
              await repository.expulsarIntegrante(
                teamId,
                integranteId
              );

              setIntento((v) => v + 1);

              Alert.alert(
                'Jugador retirado',
                'La plantilla fue actualizada correctamente.'
              );
            } catch (e: unknown) {
              Alert.alert(
                'Error',
                e instanceof Error
                  ? e.message
                  : 'No se pudo expulsar al jugador.'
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

  if (cargando || (listo && cargandoEquipo)) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Cargando información del equipo...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !equipo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>Detalle del equipo</Text>

          <Text style={local.error}>
            {errorSesion ??
              error ??
              (!listo
                ? 'Debes iniciar sesión.'
                : 'Equipo no disponible.')}
          </Text>

          {listo && id && (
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

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, local.content]}
      >
        <PrimaryButton
          label="‹ Volver"
          variant="secondary"
          disabled={ocupado}
          onPress={volver}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · EQUIPOS
        </Text>

        {/* IDENTIDAD DEL EQUIPO */}

        <View style={local.hero}>
          <View style={local.shield}>
            {equipo.escudoUrl && !errorImagen ? (
              <Image
                source={{ uri: equipo.escudoUrl }}
                style={local.image}
                onError={() => setErrorImagen(true)}
              />
            ) : (
              <Text style={local.initials}>
                {equipo.nombre.slice(0, 2).toUpperCase()}
              </Text>
            )}
          </View>

          <Text style={local.teamName}>
            {equipo.nombre}
          </Text>

          <View style={local.badge}>
            <Text style={local.green}>
              FÚTBOL {equipo.modalidad}
            </Text>
          </View>

          <Text style={s.subtitle}>
            Capitán: {capitan?.jugador.nombre ?? 'No disponible'}
          </Text>

          <Text style={local.green}>
            {esCapitan
              ? '★ Eres el capitán'
              : perteneceAlEquipo
                ? 'Eres integrante del equipo'
                : 'Información del equipo'}
          </Text>
        </View>

        {/* ESTADÍSTICAS DE LA PLANTILLA */}

        <View style={local.stats}>
          <View style={local.stat}>
            <Text style={local.number}>
              {integrantes.length}
            </Text>

            <Text style={local.statLabel}>
              Jugadores
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {registrados}
            </Text>

            <Text style={local.statLabel}>
              Registrados
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {invitados}
            </Text>

            <Text style={local.statLabel}>
              Invitados
            </Text>
          </View>
        </View>

        {/* ESTADO DE LA ALINEACIÓN */}

        <View style={local.card}>
          <Text style={local.name}>
            Estado de la plantilla
          </Text>

          <Text style={local.green}>
            {integrantes.length}/{equipo.modalidad} jugadores
            requeridos
          </Text>

          <View style={local.progress}>
            <View
              style={[
                local.progressFill,
                {
                  width: `${Math.min(
                    100,
                    (integrantes.length / equipo.modalidad) * 100
                  )}%`,
                },
              ]}
            />
          </View>

          <Text
            style={
              faltantes > 0
                ? local.warningText
                : local.green
            }
          >
            {faltantes > 0
              ? `Faltan ${faltantes} jugadores para completar la alineación titular.`
              : '✓ Plantilla mínima completa'}
          </Text>
        </View>

        {/* ADMINISTRACIÓN DEL EQUIPO */}

        {esCapitan && (
          <>
            <Text style={s.heading}>
              Administrar equipo
            </Text>

            <PrimaryButton
              label="+ Agregar jugador"
              disabled={ocupado}
              onPress={() => navegar('agregar-jugador')}
            />

            <PrimaryButton
              label="Gestionar invitaciones"
              variant="secondary"
              disabled={ocupado}
              onPress={() => navegar('invitaciones')}
            />

            <PrimaryButton
              label="Editar equipo"
              variant="secondary"
              disabled={ocupado}
              onPress={() => navegar('editar')}
            />
          </>
        )}

        {/* ACCESO PARA CAPITÁN E INTEGRANTES */}

        {(esCapitan || perteneceAlEquipo) && (
          <PrimaryButton
            label={
              esCapitan
                ? 'Gestionar capitanía'
                : 'Consultar solicitudes de capitanía'
            }
            variant="secondary"
            disabled={ocupado}
            onPress={() => navegar('capitania')}
          />
        )}

        {/* PLANTILLA DEL EQUIPO */}

        <Text style={s.heading}>
          Plantilla del equipo
        </Text>

        <Text style={s.subtitle}>
          {integrantes.length} integrantes activos
        </Text>

        {integrantes.length === 0 && (
          <View style={local.card}>
            <Text style={s.subtitle}>
              No hay jugadores en la plantilla.
            </Text>
          </View>
        )}

        {[...integrantes]
          .sort((a, b) => a.dorsal - b.dorsal)
          .map((integrante) => {
            const jugador = integrante.jugador;

            const esCapitanJugador =
              jugador.userId === equipo.capitanId;

            return (
              <View
                key={integrante.id}
                style={local.card}
              >
                <View style={local.playerRow}>
                  <View style={local.dorsal}>
                    <Text style={local.number}>
                      {integrante.dorsal}
                    </Text>
                  </View>

                  <View style={local.grow}>
                    <Text style={local.name}>
                      {jugador.nombre}
                    </Text>

                    <Text style={s.subtitle}>
                      {jugador.userId
                        ? 'Jugador registrado'
                        : 'Jugador invitado'}
                    </Text>

                    {integrante.posicion && (
                      <Text style={s.subtitle}>
                        {integrante.posicion}
                      </Text>
                    )}

                    {esCapitanJugador && (
                      <Text style={local.green}>
                        ★ Capitán
                      </Text>
                    )}

                    {userId === jugador.userId && (
                      <Text style={local.muted}>
                        Tú
                      </Text>
                    )}
                  </View>
                </View>

                {esCapitan && !esCapitanJugador && (
                  <PrimaryButton
                    label="Expulsar jugador"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() =>
                      expulsar(
                        integrante.id,
                        jugador.nombre
                      )
                    }
                  />
                )}
              </View>
            );
          })}

        <View style={local.card}>
          <Text style={local.green}>
            Equipo permanente
          </Text>

          <Text style={s.subtitle}>
            Los cambios en esta plantilla no modifican
            las alineaciones oficiales de torneos anteriores.
          </Text>

          <Text style={local.muted}>
            Creado el{' '}
            {new Date(equipo.creadoEn).toLocaleDateString('es-PE')}
          </Text>
        </View>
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
  hero: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: '#19231B',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#304032',
  },
  shield: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: '#263D20',
    borderWidth: 2,
    borderColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    color: '#A3E635',
    fontSize: 40,
    fontWeight: '900',
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  badge: {
    backgroundColor: '#304A20',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: '#19231B',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#304032',
    gap: 6,
    alignItems: 'center',
  },
  statLabel: {
    color: '#94A398',
    fontSize: 11,
    textAlign: 'center',
  },
  number: {
    color: '#A3E635',
    fontSize: 25,
    fontWeight: '800',
  },
  green: {
    color: '#A3E635',
    fontWeight: '700',
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    gap: 12,
  },
  progress: {
    height: 9,
    borderRadius: 10,
    backgroundColor: '#304032',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: '#A3E635',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dorsal: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  muted: {
    color: '#94A398',
    fontSize: 12,
  },
  warningText: {
    color: '#FBBF24',
    lineHeight: 20,
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});