import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Share,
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
  InvitacionEquipo,
  EstadoInvitacion,
} from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

// ==========================================
// ESTADOS DE INVITACIÓN
// ==========================================

const ESTADOS: Record<EstadoInvitacion, string> = {
  pendiente: 'Disponible',
  aceptada: 'Utilizada',
  rechazada: 'Rechazada',
  expirada: 'Expirada',
  revocada: 'Revocada',
};

const COLORES: Record<EstadoInvitacion, string> = {
  pendiente: '#A3E635',
  aceptada: '#60A5FA',
  rechazada: '#F87171',
  expirada: '#FBBF24',
  revocada: '#F87171',
};

function obtenerEstado(
  invitacion: InvitacionEquipo
): EstadoInvitacion {
  if (
    invitacion.estado === 'pendiente' &&
    new Date(invitacion.expiraEn).getTime() <= Date.now()
  ) {
    return 'expirada';
  }

  if (
    invitacion.estado === 'pendiente' &&
    invitacion.usos >= invitacion.maxUsos
  ) {
    return 'aceptada';
  }

  return invitacion.estado;
}

// ==========================================
// PANTALLA DE INVITACIONES
// ==========================================

export default function InvitacionesScreen() {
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

  const [invitaciones, setInvitaciones] =
    useState<InvitacionEquipo[]>([]);

  const [ocupado, setOcupado] = useState(false);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [intento, setIntento] = useState(0);

  const [error, setError] =
    useState<string | null>(null);

  const ejecutando = useRef(false);

  // ========================================
  // RECUPERAR INVITACIONES PERSISTENTES
  // ========================================

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setError(null);

      if (!listo || !id) {
        setEquipo(null);
        setInvitaciones([]);
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);
      setEquipo(null);
      setInvitaciones([]);

      async function cargar() {
        try {
          const datosEquipo =
            await repository.obtenerEquipo(id);

          if (!activo) return;

          setEquipo(datosEquipo);

          if (datosEquipo.capitanId !== userId) {
            setInvitaciones([]);
            return;
          }

          const datosInvitaciones =
            await repository.listarInvitaciones(id);

          if (activo) {
            setInvitaciones(datosInvitaciones);
          }
        } catch (e: unknown) {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar las invitaciones.'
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
    }, [repository, listo, userId, id, intento])
  );

  const esCapitan = Boolean(
    listo &&
      equipo &&
      equipo.capitanId === userId
  );

  const disponibles = invitaciones.filter(
    (item) => obtenerEstado(item) === 'pendiente'
  ).length;

  const utilizadas = invitaciones.filter(
    (item) => obtenerEstado(item) === 'aceptada'
  ).length;

  const inactivas =
    invitaciones.length - disponibles - utilizadas;

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/equipos' as Href);
    }
  }

  function actualizar() {
    if (!ejecutando.current) {
      setIntento((valor) => valor + 1);
    }
  }

  // ========================================
  // GENERAR NUEVA INVITACIÓN
  // ========================================

  async function generar() {
    if (
      ejecutando.current ||
      !esCapitan ||
      !id
    ) {
      return;
    }

    ejecutando.current = true;
    setOcupado(true);
    setError(null);

    try {
      const nueva =
        await repository.generarInvitacion(id);

      setInvitaciones((anteriores) => [
        nueva,
        ...anteriores,
      ]);

      Alert.alert(
        'Invitación generada',
        `Tu nuevo código es ${nueva.codigo}. Puedes compartirlo con un compañero.`
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo generar la invitación.'
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  // ========================================
  // COMPARTIR CÓDIGO
  // ========================================

  async function compartir(
    invitacion: InvitacionEquipo
  ) {
    if (
      !equipo ||
      !esCapitan ||
      ocupado ||
      obtenerEstado(invitacion) !== 'pendiente'
    ) {
      return;
    }

    try {
      await repository.validarInvitacion(
        invitacion.codigo
      );

      await Share.share({
        message:
          `⚽ ¡Únete a ${equipo.nombre} en PelotaYa!\n\n` +
          `Equipo: ${equipo.nombre}\n` +
          `Modalidad: Fútbol ${equipo.modalidad}\n` +
          `Código: ${invitacion.codigo}\n\n` +
          '1. Abre PelotaYa.\n' +
          '2. Ingresa a Mis equipos.\n' +
          '3. Selecciona Unirme con código.\n' +
          '4. Ingresa el código de invitación.\n\n' +
          `Válido hasta: ${new Date(
            invitacion.expiraEn
          ).toLocaleDateString('es-PE')}\n\n` +
          '¡Nos vemos en la cancha!\n\n' +
          'Modo de desarrollo: el código funciona en el dispositivo donde fue generado.',
      });
    } catch (e: unknown) {
      Alert.alert(
        'No se pudo compartir',
        e instanceof Error
          ? e.message
          : 'La invitación no está disponible.'
      );

      actualizar();
    }
  }

  // ========================================
  // REVOCAR INVITACIÓN
  // ========================================

  function revocar(invitacionId: string) {
    if (!esCapitan || ejecutando.current) return;

    Alert.alert(
      'Revocar invitación',
      'El código dejará de estar disponible y no podrá utilizarse nuevamente.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Revocar',
          style: 'destructive',
          onPress: async () => {
            if (ejecutando.current) return;

            ejecutando.current = true;
            setOcupado(true);
            setError(null);

            try {
              await repository.revocarInvitacion(
                invitacionId
              );

              setInvitaciones((anteriores) =>
                anteriores.map((item) =>
                  item.id === invitacionId
                    ? {
                        ...item,
                        estado: 'revocada',
                      }
                    : item
                )
              );

              Alert.alert(
                'Invitación revocada',
                'El código ya no puede utilizarse.'
              );
            } catch (e: unknown) {
              setError(
                e instanceof Error
                  ? e.message
                  : 'No se pudo revocar la invitación.'
              );
            } finally {
              ejecutando.current = false;
              setOcupado(false);
            }
          },
        },
      ]
    );
  }

  // ========================================
  // ESTADO DE CARGA
  // ========================================

  if (cargando || (listo && cargandoDatos)) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Cargando invitaciones...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ========================================
  // VALIDAR ACCESO DEL CAPITÁN
  // ========================================

  if (!listo || !equipo || !esCapitan) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Invitaciones
          </Text>

          <Text style={local.error}>
            {errorSesion ??
              error ??
              (!listo
                ? 'Debes iniciar sesión.'
                : !equipo
                  ? 'Equipo no disponible.'
                  : 'Solo el capitán puede gestionar invitaciones.')}
          </Text>

          {listo && error && (
            <PrimaryButton
              label="Reintentar"
              onPress={actualizar}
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

  // ========================================
  // INTERFAZ PRINCIPAL
  // ========================================

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, local.content]}
        refreshControl={
          <RefreshControl
            refreshing={cargandoDatos}
            onRefresh={actualizar}
            colors={['#A3E635']}
            tintColor="#A3E635"
            enabled={!ocupado}
          />
        }
      >
        <PrimaryButton
          label="‹ Volver"
          variant="secondary"
          disabled={ocupado}
          onPress={volver}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · INVITACIONES
        </Text>

        <Text style={local.title}>
          Invita a tus compañeros
        </Text>

        <Text style={s.subtitle}>
          Genera y comparte códigos para incorporar
          nuevos jugadores a tu equipo.
        </Text>

        {/* EQUIPO ACTUAL */}

        <View style={local.hero}>
          <View style={local.shield}>
            <Text style={local.initials}>
              {equipo.nombre.slice(0, 2).toUpperCase()}
            </Text>
          </View>

          <View style={local.grow}>
            <Text style={local.teamName}>
              {equipo.nombre}
            </Text>

            <Text style={s.subtitle}>
              Fútbol {equipo.modalidad}
            </Text>

            <Text style={local.green}>
              ★ Administrador del equipo
            </Text>
          </View>
        </View>

        {/* RESUMEN DE INVITACIONES */}

        <View style={local.stats}>
          <View style={local.stat}>
            <Text style={local.number}>
              {disponibles}
            </Text>

            <Text style={local.statLabel}>
              Disponibles
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {utilizadas}
            </Text>

            <Text style={local.statLabel}>
              Utilizadas
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {inactivas}
            </Text>

            <Text style={local.statLabel}>
              Inactivas
            </Text>
          </View>
        </View>

        <PrimaryButton
          label={
            ocupado
              ? 'Procesando...'
              : '+ Generar invitación'
          }
          disabled={ocupado}
          onPress={() => void generar()}
        />

        <View style={local.info}>
          <Text style={local.green}>
            ¿Cómo funcionan las invitaciones?
          </Text>

          <Text style={s.subtitle}>
            Cada código permite incorporar a un jugador
            y tiene una vigencia de siete días.
          </Text>

          <Text style={s.subtitle}>
            El jugador puede aceptar la invitación con
            una cuenta registrada o como invitado,
            según corresponda.
          </Text>
        </View>

        {/* HISTORIAL PERSISTENTE */}

        <Text style={s.heading}>
          Historial de invitaciones
        </Text>

        <Text style={s.subtitle}>
          {invitaciones.length} códigos generados
        </Text>

        {error && (
          <View style={local.errorBox}>
            <Text style={local.error}>
              {error}
            </Text>

            <PrimaryButton
              label="Actualizar"
              variant="secondary"
              disabled={ocupado}
              onPress={actualizar}
            />
          </View>
        )}

        {!error && invitaciones.length === 0 && (
          <View style={local.empty}>
            <Text style={local.emptyIcon}>✉</Text>

            <Text style={local.name}>
              Aún no tienes invitaciones
            </Text>

            <Text style={local.emptyText}>
              Genera tu primer código y comienza
              a reunir a tus compañeros.
            </Text>

            <PrimaryButton
              label="Crear primera invitación"
              disabled={ocupado}
              onPress={() => void generar()}
            />
          </View>
        )}

        {invitaciones.map((item) => {
          const estado = obtenerEstado(item);

          const disponible =
            estado === 'pendiente';

          return (
            <View
              key={item.id}
              style={[
                local.card,
                disponible && local.activeCard,
              ]}
            >
              <View style={local.cardHeader}>
                <Text style={local.muted}>
                  Código de invitación
                </Text>

                <View
                  style={[
                    local.statusBadge,
                    {
                      borderColor: COLORES[estado],
                    },
                  ]}
                >
                  <Text
                    style={[
                      local.statusText,
                      {
                        color: COLORES[estado],
                      },
                    ]}
                  >
                    {ESTADOS[estado]}
                  </Text>
                </View>
              </View>

              <Text
                selectable
                style={[
                  local.code,
                  !disponible && local.inactiveCode,
                ]}
              >
                {item.codigo}
              </Text>

              <View style={local.separator} />

              <View style={local.infoRow}>
                <Text style={local.muted}>
                  Usos
                </Text>

                <Text style={local.value}>
                  {item.usos}/{item.maxUsos}
                </Text>
              </View>

              <View style={local.infoRow}>
                <Text style={local.muted}>
                  Fecha de creación
                </Text>

                <Text style={local.value}>
                  {new Date(
                    item.creadoEn
                  ).toLocaleDateString('es-PE')}
                </Text>
              </View>

              <View style={local.infoRow}>
                <Text style={local.muted}>
                  Fecha de vencimiento
                </Text>

                <Text style={local.value}>
                  {new Date(
                    item.expiraEn
                  ).toLocaleDateString('es-PE')}
                </Text>
              </View>

              {disponible && (
                <>
                  <PrimaryButton
                    label="Compartir invitación"
                    disabled={ocupado}
                    onPress={() => void compartir(item)}
                  />

                  <PrimaryButton
                    label="Revocar código"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() => revocar(item.id)}
                  />
                </>
              )}

              {estado === 'aceptada' && (
                <Text style={local.muted}>
                  Este código ya fue utilizado.
                </Text>
              )}

              {estado === 'expirada' && (
                <Text style={local.muted}>
                  La vigencia de este código terminó.
                </Text>
              )}

              {estado === 'revocada' && (
                <Text style={local.muted}>
                  Este código fue desactivado por un capitán.
                </Text>
              )}
            </View>
          );
        })}

        {invitaciones.length > 0 && (
          <PrimaryButton
            label="Actualizar historial"
            variant="secondary"
            disabled={ocupado}
            onPress={actualizar}
          />
        )}

        {/* INFORMACIÓN DE INTEGRACIÓN */}

        <View style={local.info}>
          <Text style={local.green}>
            Almacenamiento persistente local
          </Text>

          <Text style={s.subtitle}>
            Las invitaciones se conservan en este dispositivo.
            La sincronización entre celulares estará
            disponible cuando se integre el backend.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// ESTILOS
// ==========================================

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 18,
    padding: 18,
  },
  shield: {
    width: 65,
    height: 65,
    borderRadius: 18,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#A3E635',
    fontSize: 25,
    fontWeight: '900',
  },
  grow: {
    flex: 1,
    gap: 6,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    alignItems: 'center',
    gap: 6,
  },
  number: {
    color: '#A3E635',
    fontSize: 27,
    fontWeight: '900',
  },
  statLabel: {
    color: '#94A398',
    fontSize: 11,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  activeCard: {
    borderColor: '#638D36',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  code: {
    color: '#A3E635',
    backgroundColor: '#101510',
    borderRadius: 12,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
    paddingVertical: 18,
  },
  inactiveCode: {
    color: '#94A398',
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  separator: {
    height: 1,
    backgroundColor: '#304032',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  value: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  info: {
    backgroundColor: '#19231B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#304032',
    padding: 16,
    gap: 10,
  },
  green: {
    color: '#A3E635',
    fontWeight: '700',
  },
  muted: {
    color: '#94A398',
    fontSize: 13,
    lineHeight: 19,
  },
  empty: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  emptyIcon: {
    color: '#A3E635',
    fontSize: 44,
  },
  emptyText: {
    color: '#94A398',
    textAlign: 'center',
    lineHeight: 21,
  },
  errorBox: {
    backgroundColor: '#301D1D',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});