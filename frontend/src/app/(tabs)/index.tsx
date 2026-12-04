
import { useMemo, useState } from 'react';
import { FlatList, Image, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import {
  EmptyState,
  IconButton,
  PrimaryButton,
  SearchInput,
} from '@/components/sport';

import { PichangaCard } from '@/components/sport/PichangaCard';
import { useSesion } from '@/context/SesionContext';
import { useAppSelector } from '@/store/hooks';

import {
  selectPichangas,
  type EstadoPichanga,
} from '@/store/pichangasSlice';

import { ScreenStyles as s } from '@/theme';
import { PichangaStyles as f } from '@/theme/pichanga-styles';

import OrganizadorHome from '@/features/inicio/OrganizadorHome';

// ======================================================
// FILTROS DE PICHANGAS
// ======================================================

const filters = [
  ['todas', 'Todas'],
  ['abierta', 'Abiertas'],
  ['completa', 'Completas'],
  ['cancelada', 'Canceladas'],
] as const;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// ======================================================
// PANTALLA PRINCIPAL
// ======================================================

export default function HomeScreen() {
  const router = useRouter();

  const {
    usuario,
    perfil,
    rolActivo,
    puedeOrganizar,
  } = useSesion();

  // Verificar el rol activo y los permisos
  const esOrganizador =
    rolActivo === 'organizador' && puedeOrganizar;

  // Datos compartidos desde Redux
  const items = useAppSelector(selectPichangas);

  const [query, setQuery] = useState('');

  const [filter, setFilter] =
    useState<EstadoPichanga | 'todas'>('todas');

  // ======================================================
  // ESTADISTICAS DINAMICAS - LABORATORIO 04
  // ======================================================

  const estadisticas = useMemo(() => {
    return {
      total: items.length,

      abiertas: items.filter(
        (p) => p.estado === 'abierta'
      ).length,

      completas: items.filter(
        (p) => p.estado === 'completa'
      ).length,

      canceladas: items.filter(
        (p) => p.estado === 'cancelada'
      ).length,
    };
  }, [items]);

  // ======================================================
  // BUSQUEDA Y FILTRADO
  // ======================================================

  const data = useMemo(() => {
    const texto = normalize(query.trim());

    return items.filter((p) => {
      const coincideEstado =
        filter === 'todas' || p.estado === filter;

      const coincideBusqueda = normalize(
        `${p.titulo} ${p.cancha} ${p.zona}`
      ).includes(texto);

      return coincideEstado && coincideBusqueda;
    });
  }, [items, query, filter]);

  const limpiarFiltros = () => {
    setQuery('');
    setFilter('todas');
  };

  // ======================================================
  // INICIO DEL ORGANIZADOR
  // ======================================================

  if (esOrganizador) {
    return <OrganizadorHome />;
  }

  // ======================================================
  // INICIO DEL PELOTERO
  // ======================================================

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={s.page}
    >
      <FlatList
        style={s.scroll}
        contentContainerStyle={[s.content, f.content]}
        data={data}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"

        ListHeaderComponent={
          <View style={f.field}>

            {/* ENCABEZADO PRINCIPAL */}

            <View style={s.header}>
              <Image
                source={require('@/assets/images/pelotaya/logo.png')}
                accessibilityLabel="PelotaYa"
                style={s.logo}
              />

              <View style={f.grow}>
                <Text style={s.heading}>
                  Hola, {perfil?.nombre ?? usuario?.nombre ?? 'Pelotero'}
                </Text>

                <Text style={s.subtitle}>
                  Perfil pelotero
                </Text>
              </View>

              <IconButton
                symbol="🔔"
                label="Notificaciones"
                size="sm"
                onPress={() =>
                  router.push('/notificaciones')
                }
              />
            </View>

            {/* PANEL DE TORNEOS */}

            <View style={s.panel}>
              <Text style={s.eyebrow}>
                PELOTAYA COMPETICIONES
              </Text>

              <Text style={s.heading}>
                Encuentra tu próximo torneo
              </Text>

              <Text style={s.subtitle}>
                Compite con otros equipos, demuestra
                tu nivel y construye tu historial deportivo.
              </Text>

              <PrimaryButton
                label="Explorar torneos"
                onPress={() =>
                  router.push('/torneos')
                }
              />

              <PrimaryButton
                label="Mis estadísticas"
                variant="secondary"
                onPress={() =>
                  router.push('/stats')
                }
              />

              <PrimaryButton
                label="Asistente IA"
                variant="secondary"
                onPress={() =>
                  router.push('/chat')
                }
              />
            </View>

            <PrimaryButton label="Mis equipos" onPress={() => router.push("/equipos")} />
            <PrimaryButton label="Mis grupos y triangulares" onPress={() => router.push({ pathname: "/comunidad" })} />

            {/* SECCION DE PICHANGAS */}

            <Text style={s.title}>
              Mis pichangas
            </Text>

            <Text style={s.subtitle}>
              Resumen de tus pichangas registradas
            </Text>

            {/* ESTADISTICAS CONECTADAS A REDUX */}

            <View style={f.statsContainer}>

              <View style={f.statCard}>
                <Text style={f.statNumber}>
                  {estadisticas.total}
                </Text>

                <Text style={f.statLabel}>
                  Total
                </Text>
              </View>

              <View style={f.statCard}>
                <Text style={f.statNumber}>
                  {estadisticas.abiertas}
                </Text>

                <Text style={f.statLabel}>
                  Abiertas
                </Text>
              </View>

              <View style={f.statCard}>
                <Text style={f.statNumber}>
                  {estadisticas.completas}
                </Text>

                <Text style={f.statLabel}>
                  Completas
                </Text>
              </View>

              <View style={f.statCard}>
                <Text style={f.statNumber}>
                  {estadisticas.canceladas}
                </Text>

                <Text style={f.statLabel}>
                  Canceladas
                </Text>
              </View>

            </View>

            {/* CREAR PICHANGA */}

            <PrimaryButton
              label="Crear pichanga"
              onPress={() =>
                router.push('/crear')
              }
            />

            {/* BUSCADOR */}

            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar por título, cancha o zona"
            />

            {/* FILTROS POR ESTADO */}

            <View style={s.row}>
              {filters.map(([key, label]) => (
                <PrimaryButton
                  key={key}
                  style={{
                    flexBasis: '47%',
                    flexGrow: 1,
                  }}
                  label={label}
                  variant={
                    filter === key
                      ? 'primary'
                      : 'secondary'
                  }
                  onPress={() => setFilter(key)}
                />
              ))}
            </View>

            {/* CANTIDAD DE RESULTADOS */}

            <Text
              accessibilityLiveRegion="polite"
              style={s.subtitle}
            >
              {data.length} resultados
            </Text>

          </View>
        }

        // LISTADO DE PICHANGAS

        renderItem={({ item }) => (
          <PichangaCard
            pichanga={item}
            onPress={() =>
              router.push(`/pichanga/${item.id}`)
            }
          />
        )}

        // ESTADO VACIO

        ListEmptyComponent={
          <EmptyState
            title={
              items.length
                ? 'Sin coincidencias'
                : 'Tu primera pichanga empieza aquí'
            }

            message={
              items.length
                ? 'Prueba otro título, cancha, zona o estado.'
                : 'Crea una pichanga y aparecerá en esta lista.'
            }

            actionLabel={
              items.length
                ? 'Limpiar filtros'
                : 'Crear pichanga'
            }

            onAction={() => {
              if (items.length) {
                limpiarFiltros();
              } else {
                router.push('/crear');
              }
            }}
          />
        }
      />
    </SafeAreaView>
  );
}
