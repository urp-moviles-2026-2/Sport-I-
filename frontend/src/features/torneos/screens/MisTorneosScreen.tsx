import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
  type Href,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import type {
  Torneo,
  EstadoTorneo,
} from '@/contracts/pelotaya';

import { useTorneosRepository } from '../repository';

const ESTADOS: Record<EstadoTorneo, string> = {
  borrador: 'Borrador',
  inscripciones_abiertas: 'Inscripciones abiertas',
  inscripciones_cerradas: 'Inscripciones cerradas',
  llaves_generadas: 'Llaves generadas',
  en_competicion: 'En competición',
  finalizado: 'Finalizado',
  cancelado: 'Cancelado',
};

export default function MisTorneosScreen() {
  const router = useRouter();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneos, setTorneos] = useState<Torneo[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [intento, setIntento] = useState(0);

  const [error, setError] =
    useState<string | null>(null);

  const bloqueo = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setTorneos([]);
      setError(null);

      if (!listo || !userId || !puedeOrganizar) {
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);

      repository
        .listarMisTorneos(userId)
        .then((datos) => {
          if (activo) setTorneos(datos);
        })
        .catch((e: unknown) => {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar los torneos.'
            );
          }
        })
        .finally(() => {
          if (activo) setCargandoDatos(false);
        });

      return () => {
        activo = false;
      };
    }, [repository, listo, userId, puedeOrganizar, intento])
  );

  const borradores = torneos.filter(
    (item) => item.estado === 'borrador'
  ).length;

  const abiertos = torneos.filter(
    (item) =>
      item.estado === 'inscripciones_abiertas' &&
      new Date(item.cierreInscripciones).getTime() >
        Date.now()
  ).length;

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/explorar-torneos' as Href);
    }
  }

  function navegar(
    ruta: 'editar' | 'inscripciones' | 'confirmados',
    id: string
  ) {
    router.push(
      `/gestion-torneos/${ruta}?id=${encodeURIComponent(
        id
      )}` as Href
    );
  }

  function cambiarEstado(
    torneo: Torneo,
    accion: 'publicar' | 'cerrar'
  ) {
    if (
      bloqueo.current ||
      !listo ||
      !puedeOrganizar
    ) {
      return;
    }

    const publicar = accion === 'publicar';

    Alert.alert(
      publicar
        ? 'Publicar torneo'
        : 'Cerrar inscripciones',
      publicar
        ? `¿Deseas publicar ${torneo.nombre}? Los equipos podrán solicitar su inscripción.`
        : 'Los equipos ya no podrán enviar nuevas solicitudes.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: publicar ? 'Publicar' : 'Cerrar',
          onPress: async () => {
            if (bloqueo.current) return;

            bloqueo.current = true;
            setOcupado(true);
            setError(null);

            try {
              if (publicar) {
                await repository.publicarTorneo(torneo.id);
              } else {
                await repository.cerrarInscripciones(torneo.id);
              }

              setIntento((v) => v + 1);

              Alert.alert(
                'Operación exitosa',
                publicar
                  ? 'El torneo fue publicado.'
                  : 'Las inscripciones fueron cerradas.'
              );
            } catch (e: unknown) {
              setError(
                e instanceof Error
                  ? e.message
                  : 'No se pudo actualizar el torneo.'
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

  if (cargando) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !puedeOrganizar) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Panel del organizador
          </Text>

          <Text style={local.error}>
            {errorSesion ??
              (!listo
                ? 'Debes iniciar sesión.'
                : 'No tienes permisos para organizar torneos.')}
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
          PELOTAYA · ORGANIZADOR
        </Text>

        <Text style={local.title}>
          Mis torneos
        </Text>

        <Text style={s.subtitle}>
          Administra tus competiciones,
          inscripciones y equipos participantes.
        </Text>

        <View style={local.stats}>
          <View style={local.stat}>
            <Text style={local.number}>
              {torneos.length}
            </Text>

            <Text style={local.muted}>Total</Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {borradores}
            </Text>

            <Text style={local.muted}>
              Borradores
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {abiertos}
            </Text>

            <Text style={local.muted}>
              Abiertos
            </Text>
          </View>
        </View>

        <PrimaryButton
          label="+ Crear torneo"
          disabled={ocupado}
          onPress={() =>
            router.push('/gestion-torneos/crear' as Href)
          }
        />

        {error && (
          <View style={local.card}>
            <Text style={local.error}>{error}</Text>

            <PrimaryButton
              label="Reintentar"
              variant="secondary"
              disabled={ocupado}
              onPress={() => setIntento((v) => v + 1)}
            />
          </View>
        )}

        <Text style={s.heading}>
          Tus competiciones
        </Text>

        {cargandoDatos ? (
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />
        ) : torneos.length === 0 && !error ? (
          <View style={local.empty}>
            <Text style={local.emptyIcon}>🏆</Text>

            <Text style={local.cardTitle}>
              Aún no tienes torneos
            </Text>

            <Text style={local.emptyText}>
              Crea tu primera competición y comienza
              a recibir inscripciones.
            </Text>

            <PrimaryButton
              label="Crear primer torneo"
              onPress={() =>
                router.push('/gestion-torneos/crear' as Href)
              }
            />
          </View>
        ) : (
          torneos.map((torneo) => {
            const esBorrador =
              torneo.estado === 'borrador';

            const puedeGestionar =
              torneo.estado === 'inscripciones_abiertas' ||
              torneo.estado === 'inscripciones_cerradas';

            return (
              <View key={torneo.id} style={local.card}>
                <View style={local.cardHeader}>
                  <Text style={local.green}>
                    FÚTBOL {torneo.modalidad}
                  </Text>

                  <Text
                    style={{
                      color: esBorrador
                        ? '#FBBF24'
                        : '#A3E635',
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {ESTADOS[torneo.estado]}
                  </Text>
                </View>

                <Text style={local.cardTitle}>
                  {torneo.nombre}
                </Text>

                <Text style={s.subtitle}>
                  📍 {torneo.distrito}
                </Text>

                <Text style={s.subtitle}>
                  📅 {new Date(
                    torneo.fechaInicio
                  ).toLocaleDateString('es-PE')}
                </Text>

                <Text style={s.subtitle}>
                  👥 {torneo.maxEquipos} equipos
                </Text>

                <PrimaryButton
                  label="Ver detalle"
                  variant="secondary"
                  disabled={ocupado}
                  onPress={() =>
                    router.push(
                      `/explorar-torneos/${encodeURIComponent(
                        torneo.id
                      )}` as Href
                    )
                  }
                />

                {esBorrador && (
                  <>
                    <PrimaryButton
                      label="Editar torneo"
                      variant="secondary"
                      disabled={ocupado}
                      onPress={() =>
                        navegar('editar', torneo.id)
                      }
                    />

                    <PrimaryButton
                      label="Publicar torneo"
                      disabled={ocupado}
                      onPress={() =>
                        cambiarEstado(torneo, 'publicar')
                      }
                    />
                  </>
                )}

                {puedeGestionar && (
                  <PrimaryButton
                    label="Gestionar inscripciones"
                    disabled={ocupado}
                    onPress={() =>
                      navegar('inscripciones', torneo.id)
                    }
                  />
                )}

                {!esBorrador &&
                  torneo.estado !== 'cancelado' && (
                    <PrimaryButton
                      label="Equipos confirmados"
                      variant="secondary"
                      disabled={ocupado}
                      onPress={() =>
                        navegar('confirmados', torneo.id)
                      }
                    />
                  )}

                {torneo.estado ===
                  'inscripciones_abiertas' && (
                  <PrimaryButton
                    label="Cerrar inscripciones"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() =>
                      cambiarEstado(torneo, 'cerrar')
                    }
                  />
                )}
              </View>
            );
          })
        )}

        <PrimaryButton
          label="Actualizar torneos"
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  number: {
    color: '#A3E635',
    fontSize: 28,
    fontWeight: '900',
  },
  muted: {
    color: '#94A398',
    fontSize: 12,
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
    fontSize: 12,
  },
  empty: {
    backgroundColor: '#19231B',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  emptyIcon: {
    fontSize: 50,
  },
  emptyText: {
    color: '#94A398',
    textAlign: 'center',
    lineHeight: 21,
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});