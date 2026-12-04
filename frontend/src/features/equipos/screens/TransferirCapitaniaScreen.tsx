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
  EquipoDetalle,
  TransferenciaCapitania,
} from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

const ESTADOS = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
};

export default function TransferirCapitaniaScreen() {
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

  const [transferencias, setTransferencias] =
    useState<TransferenciaCapitania[]>([]);

  const [seleccionado, setSeleccionado] =
    useState<string | null>(null);

  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const bloqueo = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setEquipo(null);
      setTransferencias([]);
      setSeleccionado(null);
      setError(null);

      if (!listo || !id) {
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);

      Promise.all([
        repository.obtenerEquipo(id),
        repository.listarTransferenciasCapitania(),
      ])
        .then(([datosEquipo, solicitudes]) => {
          if (!activo) return;

          setEquipo(datosEquipo);

          setTransferencias(
            solicitudes.filter((item) => item.teamId === id)
          );
        })
        .catch((e: unknown) => {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar las solicitudes.'
            );
          }
        })
        .finally(() => {
          if (activo) setCargandoDatos(false);
        });

      return () => {
        activo = false;
      };
    }, [repository, listo, id, intento])
  );

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/equipos' as Href);
    }
  }

  const esCapitan =
    listo && equipo?.capitanId === userId;

  const candidatos =
    equipo?.integrantes.filter(
      (item) =>
        item.activo &&
        item.jugador.userId !== null &&
        item.jugador.userId !== equipo.capitanId
    ) ?? [];

  const existePendiente = transferencias.some(
    (item) => item.estado === 'pendiente'
  );

  function nombreUsuario(usuarioId: string) {
    return (
      equipo?.integrantes.find(
        (item) => item.jugador.userId === usuarioId
      )?.jugador.nombre ?? 'Jugador registrado'
    );
  }

  async function ejecutar(
    operacion: () => Promise<void>
  ) {
    if (bloqueo.current) return;

    bloqueo.current = true;
    setOcupado(true);
    setError(null);

    try {
      await operacion();
      setSeleccionado(null);
      setIntento((valor) => valor + 1);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo completar la operación.'
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function solicitarTransferencia() {
    if (!equipo || !seleccionado || !esCapitan) return;

    const teamId = equipo.id;
    const nuevoCapitanId = seleccionado;

    Alert.alert(
      'Transferir capitanía',
      `¿Deseas proponer a ${nombreUsuario(
        nuevoCapitanId
      )} como nuevo capitán?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Enviar solicitud',
          onPress: () => {
            void ejecutar(async () => {
              await repository.solicitarTransferenciaCapitania(
                teamId,
                nuevoCapitanId
              );

              Alert.alert(
                'Solicitud enviada',
                'Seguirás siendo capitán hasta que el jugador acepte.'
              );
            });
          },
        },
      ]
    );
  }

  function responder(
    transferenciaId: string,
    aceptar: boolean
  ) {
    Alert.alert(
      aceptar ? 'Aceptar capitanía' : 'Rechazar solicitud',
      aceptar
        ? 'Asumirás la administración del equipo.'
        : 'La capitanía permanecerá sin cambios.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar',
          onPress: () => {
            void ejecutar(async () => {
              await repository.responderTransferenciaCapitania(
                transferenciaId,
                aceptar
              );

              Alert.alert(
                aceptar
                  ? '¡Ahora eres capitán!'
                  : 'Solicitud rechazada',
                aceptar
                  ? 'La capitanía se transfirió correctamente.'
                  : 'El capitán anterior mantiene su cargo.'
              );
            });
          },
        },
      ]
    );
  }

  if (cargando || (listo && cargandoDatos)) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator size="large" color="#A3E635" />
          <Text style={s.subtitle}>Cargando capitanía...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !equipo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>Capitanía</Text>

          <Text style={local.error}>
            {errorSesion ?? error ?? 'Equipo no disponible.'}
          </Text>

          <PrimaryButton
            label="Volver"
            variant="secondary"
            onPress={volver}
          />
        </View>
      </SafeAreaView>
    );
  }

  const perteneceAlEquipo = equipo.integrantes.some(
    (item) =>
      item.activo && item.jugador.userId === userId
  );

  if (!esCapitan && !perteneceAlEquipo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>Capitanía</Text>

          <Text style={local.error}>
            No perteneces a este equipo.
          </Text>

          <PrimaryButton
            label="Volver"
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

        <Text style={s.eyebrow}>PELOTAYA · GESTIÓN</Text>
        <Text style={local.title}>Capitanía</Text>

        <View style={local.card}>
          <Text style={local.teamName}>{equipo.nombre}</Text>

          <Text style={s.subtitle}>
            Fútbol {equipo.modalidad}
          </Text>

          <Text style={local.green}>
            ★ Capitán actual
          </Text>

          <Text style={local.label}>
            {nombreUsuario(equipo.capitanId)}
          </Text>
        </View>

        {esCapitan && (
          <>
            <Text style={s.heading}>
              Seleccionar nuevo capitán
            </Text>

            <Text style={s.subtitle}>
              Solo puedes transferir la capitanía a un
              integrante activo con una cuenta registrada.
            </Text>

            {existePendiente ? (
              <View style={local.warningBox}>
                <Text style={local.warning}>
                  Ya existe una solicitud pendiente.
                </Text>

                <Text style={s.subtitle}>
                  Debes esperar la respuesta del jugador.
                </Text>
              </View>
            ) : candidatos.length === 0 ? (
              <View style={local.card}>
                <Text style={local.label}>
                  No hay candidatos disponibles
                </Text>

                <Text style={s.subtitle}>
                  Invita a un jugador registrado para poder
                  transferir la capitanía.
                </Text>
              </View>
            ) : (
              <>
                {candidatos.map((item) => {
                  const candidatoId = item.jugador.userId;

                  if (!candidatoId) return null;

                  const activo = seleccionado === candidatoId;

                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: activo }}
                      disabled={ocupado}
                      onPress={() => setSeleccionado(candidatoId)}
                      style={[
                        local.playerCard,
                        activo && local.selected,
                      ]}
                    >
                      <View style={local.avatar}>
                        <Text style={local.avatarText}>
                          {item.dorsal}
                        </Text>
                      </View>

                      <View style={local.grow}>
                        <Text style={local.label}>
                          {item.jugador.nombre}
                        </Text>

                        <Text style={s.subtitle}>
                          Jugador registrado
                        </Text>
                      </View>

                      <Text style={local.green}>
                        {activo ? '●' : '○'}
                      </Text>
                    </Pressable>
                  );
                })}

                <PrimaryButton
                  label="Enviar solicitud"
                  disabled={!seleccionado || ocupado}
                  onPress={solicitarTransferencia}
                />
              </>
            )}
          </>
        )}

        <Text style={s.heading}>
          Historial de solicitudes
        </Text>

        {transferencias.length === 0 && (
          <View style={local.card}>
            <Text style={s.subtitle}>
              Todavía no tienes solicitudes de capitanía.
            </Text>
          </View>
        )}

        {transferencias.map((item) => {
          const recibida = item.nuevoCapitanId === userId;

          const puedeResponder =
            recibida && item.estado === 'pendiente';

          return (
            <View key={item.id} style={local.card}>
              <Text style={local.label}>
                {recibida
                  ? 'Solicitud recibida'
                  : 'Solicitud enviada'}
              </Text>

              <Text style={s.subtitle}>
                De: {nombreUsuario(item.capitanActualId)}
              </Text>

              <Text style={s.subtitle}>
                Para: {nombreUsuario(item.nuevoCapitanId)}
              </Text>

              <Text
                style={[
                  local.status,
                  {
                    color:
                      item.estado === 'aceptada'
                        ? '#A3E635'
                        : item.estado === 'rechazada'
                          ? '#F87171'
                          : '#FBBF24',
                  },
                ]}
              >
                {ESTADOS[item.estado]}
              </Text>

              <Text style={local.muted}>
                {new Date(item.creadoEn).toLocaleDateString('es-PE')}
              </Text>

              {puedeResponder && (
                <>
                  <PrimaryButton
                    label="Aceptar capitanía"
                    disabled={ocupado}
                    onPress={() => responder(item.id, true)}
                  />

                  <PrimaryButton
                    label="Rechazar solicitud"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() => responder(item.id, false)}
                  />
                </>
              )}
            </View>
          );
        })}

        {error && (
          <View style={local.card}>
            <Text style={local.error}>{error}</Text>

            <PrimaryButton
              label="Actualizar"
              variant="secondary"
              disabled={ocupado}
              onPress={() => setIntento((valor) => valor + 1)}
            />
          </View>
        )}

        <View style={local.warningBox}>
          <Text style={local.warning}>
            Importante
          </Text>

          <Text style={s.subtitle}>
            Al transferir la capitanía, perderás los permisos
            de administración, pero seguirás perteneciendo
            al equipo como jugador.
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 14,
  },
  selected: {
    borderColor: '#A3E635',
    backgroundColor: '#263D20',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#304A20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#A3E635',
    fontSize: 20,
    fontWeight: '900',
  },
  grow: {
    flex: 1,
    gap: 5,
  },
  status: {
    fontSize: 14,
    fontWeight: '800',
  },
  muted: {
    color: '#94A398',
    fontSize: 12,
  },
  warningBox: {
    backgroundColor: '#332A18',
    borderWidth: 1,
    borderColor: '#685123',
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  warning: {
    color: '#FBBF24',
    fontWeight: '800',
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});