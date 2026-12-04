import { useCallback, useState } from 'react';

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
  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setEquipo(null);
      setError(null);

      if (!listo || !id) {
        return;
      }

      repository.obtenerEquipo(id)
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
        });

      return () => {
        activo = false;
      };
    }, [repository, listo, id, intento])
  );

  const esCapitan =
    equipo?.capitanId === userId;

  function expulsar(
    integranteId: string,
    nombre: string
  ) {
    if (!equipo || !esCapitan || ocupado) {
      return;
    }

    Alert.alert(
      'Expulsar jugador',
      `¿Deseas retirar a ${nombre} del equipo?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Expulsar',
          style: 'destructive',
          onPress: async () => {
            setOcupado(true);

            try {
              await repository.expulsarIntegrante(
                equipo.id,
                integranteId
              );

              setIntento((v) => v + 1);
            } catch (e: unknown) {
              Alert.alert(
                'Error',
                e instanceof Error
                  ? e.message
                  : 'No se pudo expulsar al jugador.'
              );
            } finally {
              setOcupado(false);
            }
          },
        },
      ]
    );
  }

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
          label="Volver"
          variant="secondary"
          onPress={() => router.back()}
        />

        {(error || errorSesion) ? (
          <>
            <Text style={local.error}>
              {error || errorSesion}
            </Text>

            <PrimaryButton
              label="Reintentar"
              onPress={() => setIntento((v) => v + 1)}
            />
          </>
        ) : !cargando && !listo ? (
          <Text style={s.subtitle}>
            Debes iniciar sesión.
          </Text>
        ) : !id ? (
          <Text style={local.error}>
            Equipo no válido.
          </Text>
        ) : !equipo ? (
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />
        ) : (
          <>
            <View style={local.hero}>
              <View style={local.shield}>
                <Text style={local.initials}>
                  {equipo.nombre.slice(0, 2).toUpperCase()}
                </Text>
              </View>

              <Text style={s.title}>
                {equipo.nombre}
              </Text>

              <Text style={s.subtitle}>
                Fútbol {equipo.modalidad}
              </Text>

              {esCapitan && (
                <Text style={local.green}>
                  Eres el capitán
                </Text>
              )}
            </View>

            <View style={local.stats}>
              <View style={local.stat}>
                <Text style={local.number}>
                  {equipo.integrantes.length}
                </Text>
                <Text style={s.subtitle}>
                  Jugadores
                </Text>
              </View>

              <View style={local.stat}>
                <Text style={local.number}>
                  {equipo.modalidad}
                </Text>
                <Text style={s.subtitle}>
                  Titulares requeridos
                </Text>
              </View>
            </View>

            {esCapitan && (
              <>
                <PrimaryButton
                  label="+ Agregar jugador"
                  disabled={ocupado}
                  onPress={() =>
                    router.push({
                      pathname: '/equipos/agregar-jugador',
                      params: { id: equipo.id },
                    } as Href)
                  }
                />

                <PrimaryButton
                  label="Gestionar invitaciones"
                  variant="secondary"
                  disabled={ocupado}
                  onPress={() =>
                    router.push({
                      pathname: '/equipos/invitaciones',
                      params: { id: equipo.id },
                    } as Href)
                  }
                />
              </>
            )}

            <Text style={s.heading}>
              Plantilla del equipo
            </Text>

            {equipo.integrantes.length < equipo.modalidad && (
              <View style={local.warning}>
                <Text style={local.warningText}>
                  Necesitas al menos {equipo.modalidad} jugadores
                  para completar una alineación titular.
                </Text>
              </View>
            )}

            {[...equipo.integrantes]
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

                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={local.name}>
                          {jugador.nombre}
                        </Text>

                        <Text style={s.subtitle}>
                          {jugador.userId
                            ? 'Jugador registrado'
                            : 'Jugador invitado'}
                        </Text>

                        {esCapitanJugador && (
                          <Text style={local.green}>
                            Capitán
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
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  shield: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: '#263D20',
    borderWidth: 2,
    borderColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#A3E635',
    fontSize: 36,
    fontWeight: '900',
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    backgroundColor: '#19231B',
    padding: 16,
    borderRadius: 14,
    gap: 6,
  },
  number: {
    color: '#A3E635',
    fontSize: 24,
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
  name: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  warning: {
    backgroundColor: '#332A18',
    borderRadius: 12,
    padding: 14,
  },
  warningText: {
    color: '#FBBF24',
  },
  error: {
    color: '#F87171',
  },
});