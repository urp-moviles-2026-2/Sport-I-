import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
  StyleSheet,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
  type Href,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EmptyState,
  PrimaryButton,
} from '@/components/sport';

import { ScreenStyles as s } from '@/theme';

import type {
  EquipoDetalle,
} from '@/contracts/pelotaya';

import {
  useEquiposRepository,
} from '../repository';

export default function MisEquiposScreen() {
  const router = useRouter();

  const {
    repository,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useEquiposRepository();

  const [equipos, setEquipos] =
    useState<EquipoDetalle[]>([]);

  const [cargandoEquipos, setCargandoEquipos] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setEquipos([]);
      setError(null);

      if (!listo || !userId) {
        return;
      }

      setCargandoEquipos(true);

      repository
        .listarMisEquipos(userId)
        .then((datos) => {
          if (activo) {
            setEquipos(datos);
          }
        })
        .catch((e: unknown) => {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar los equipos.'
            );
          }
        })
        .finally(() => {
          if (activo) {
            setCargandoEquipos(false);
          }
        });

      return () => {
        activo = false;
      };
    }, [repository, userId, listo, intento])
  );

  const irACrear = () => {
    router.push('/equipos/crear' as Href);
  };

  if (cargando) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />
          <Text style={s.subtitle}>
            Preparando tus equipos...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !userId) {
    return (
      <SafeAreaView style={s.page}>
        <View style={s.content}>
          <Text style={s.title}>
            Mis equipos
          </Text>

          <Text style={s.subtitle}>
            {errorSesion ??
              'Debes iniciar sesión para continuar.'}
          </Text>

          <PrimaryButton
            label="Volver"
            variant="secondary"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <FlatList
        style={s.scroll}
        contentContainerStyle={s.content}
        data={equipos}
        keyExtractor={(item) => item.id}
        refreshing={cargandoEquipos}
        onRefresh={() =>
          setIntento((valor) => valor + 1)
        }
        ListHeaderComponent={
          <View style={local.gap}>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
            >
              <Text style={local.link}>
                ‹ Volver
              </Text>
            </Pressable>

            <Text style={s.eyebrow}>
              PELOTAYA · EQUIPOS
            </Text>

            <Text style={s.title}>
              Mis equipos
            </Text>

            <Text style={s.subtitle}>
              Crea tu equipo, reúne a tus jugadores
              y participa en torneos.
            </Text>

            <View style={local.stats}>
              <View style={local.stat}>
                <Text style={local.number}>
                  {equipos.length}
                </Text>
                <Text style={s.subtitle}>
                  Equipos
                </Text>
              </View>

              <View style={local.stat}>
                <Text style={local.number}>
                  {
                    equipos.filter(
                      (e) => e.capitanId === userId
                    ).length
                  }
                </Text>
                <Text style={s.subtitle}>
                  Como capitán
                </Text>
              </View>
            </View>

            <PrimaryButton
              label="+ Crear equipo"
              onPress={irACrear}
            />

            <Text style={s.heading}>
              Tus equipos
            </Text>

            {error && (
              <View style={local.gap}>
                <Text style={local.error}>
                  {error}
                </Text>

                <PrimaryButton
                  label="Reintentar"
                  variant="secondary"
                  onPress={() =>
                    setIntento((valor) => valor + 1)
                  }
                />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={local.card}>
            <View style={local.cardRow}>
              <View style={local.shield}>
                <Text style={local.shieldText}>
                  {item.nombre
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={local.grow}>
                <Text style={local.teamName}>
                  {item.nombre}
                </Text>

                <Text style={s.subtitle}>
                  Fútbol {item.modalidad}
                  {' · '}
                  {item.integrantes.length} jugadores
                </Text>

                <Text style={local.role}>
                  {item.capitanId === userId
                    ? 'Capitán'
                    : 'Integrante'}
                </Text>
              </View>
            </View>
          </View>
        )}
ListEmptyComponent={
  cargandoEquipos ? (
    <ActivityIndicator
      size="large"
      color="#A3E635"
    />
  ) : !error ? (
    <EmptyState
      title="Tu equipo empieza aquí"
      message="Crea tu primer equipo y reúne a tus compañeros."
      actionLabel="Crear mi equipo"
      onAction={irACrear}
    />
  ) : undefined
}
      />
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  gap: {
    gap: 14,
    marginBottom: 16,
  },
  link: {
    color: '#A3E635',
    fontSize: 16,
    fontWeight: '600',
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    padding: 18,
    borderRadius: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
  },
  number: {
    color: '#A3E635',
    fontSize: 28,
    fontWeight: '800',
  },
  card: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  shield: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#304A20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldText: {
    color: '#A3E635',
    fontSize: 20,
    fontWeight: '800',
  },
  grow: {
    flex: 1,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  role: {
    color: '#A3E635',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  error: {
    color: '#F87171',
  },
});