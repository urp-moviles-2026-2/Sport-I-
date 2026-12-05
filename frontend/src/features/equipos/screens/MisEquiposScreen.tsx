import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
  type Href,
} from 'expo-router';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  EmptyState,
  PrimaryButton,
} from '@/components/sport';

import { ScreenStyles as s } from '@/theme';

import type {
  EquipoDetalle,
  Modalidad,
} from '@/contracts/pelotaya';

import {
  useEquiposRepository,
} from '../repository';

// ==========================================
// COLORES DEL MÓDULO
// ==========================================

const COLORS = {
  primary: '#A3E635',
  primaryDark: '#263D20',
  background: '#101510',
  card: '#19231B',
  border: '#304032',
  white: '#FFFFFF',
  muted: '#94A398',
  danger: '#F87171',
  warning: '#FBBF24',
  warningBackground: '#332A18',
  successBackground: '#203A25',
};

// ==========================================
// TIPOS Y FUNCIONES AUXILIARES
// ==========================================

type FiltroModalidad = 'todos' | Modalidad;

const FILTROS: {
  value: FiltroModalidad;
  label: string;
}[] = [
  { value: 'todos', label: 'Todos' },
  { value: 5, label: 'Fútbol 5' },
  { value: 7, label: 'Fútbol 7' },
];

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function obtenerIniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/);

  if (palabras.length === 1) {
    return palabras[0].slice(0, 2).toUpperCase();
  }

  return palabras
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0))
    .join('')
    .toUpperCase();
}

function mensajeError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'No se pudieron cargar tus equipos.';
}

// ==========================================
// COMPONENTE: TARJETA DE EQUIPO
// ==========================================

type EquipoCardProps = {
  equipo: EquipoDetalle;
  userId: string;
  onPress: () => void;
};

function EquipoCard({
  equipo,
  userId,
  onPress,
}: EquipoCardProps) {
  const esCapitan = equipo.capitanId === userId;

  const jugadores = equipo.integrantes.filter(
    (integrante) => integrante.activo
  ).length;

  const plantillaCompleta =
    jugadores >= equipo.modalidad;

  const jugadoresFaltantes = Math.max(
    0,
    equipo.modalidad - jugadores
  );

  const progreso = Math.min(
    jugadores / equipo.modalidad,
    1
  );

  const [errorEscudo, setErrorEscudo] =
    useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        `Ver equipo ${equipo.nombre}, ` +
        `fútbol ${equipo.modalidad}, ` +
        `${jugadores} jugadores`
      }
      onPress={onPress}
      style={({ pressed }) => [
        local.card,
        pressed && local.cardPressed,
      ]}
    >
      {/* Información principal */}
      <View style={local.cardRow}>
        <View style={local.shield}>
          {equipo.escudoUrl && !errorEscudo ? (
            <Image
              source={{ uri: equipo.escudoUrl }}
              style={local.shieldImage}
              resizeMode="cover"
              onError={() => setErrorEscudo(true)}
            />
          ) : (
            <Text style={local.shieldText}>
              {obtenerIniciales(equipo.nombre)}
            </Text>
          )}
        </View>

        <View style={local.grow}>
          <Text
            style={local.teamName}
            numberOfLines={2}
          >
            {equipo.nombre}
          </Text>

          <Text style={local.teamDescription}>
            Fútbol {equipo.modalidad}
            {' · '}
            {jugadores}
            {jugadores === 1
              ? ' jugador'
              : ' jugadores'}
          </Text>

          <View
            style={[
              local.roleBadge,
              esCapitan
                ? local.captainBadge
                : local.memberBadge,
            ]}
          >
            <Text
              style={[
                local.roleText,
                !esCapitan && local.memberText,
              ]}
            >
              {esCapitan
                ? '★ Capitán'
                : 'Integrante'}
            </Text>
          </View>
        </View>

        <Text style={local.chevron}>›</Text>
      </View>

      {/* Separador */}
      <View style={local.divider} />

      {/* Estado de plantilla */}
      <View style={local.progressHeader}>
        <Text style={local.smallLabel}>
          Plantilla titular
        </Text>

        <Text style={local.progressNumber}>
          {jugadores}/{equipo.modalidad}
        </Text>
      </View>

      <View style={local.progressTrack}>
        <View
          style={[
            local.progressFill,
            {
              width: `${progreso * 100}%`,
            },
          ]}
        />
      </View>

      <View
        style={[
          local.statusBadge,
          plantillaCompleta
            ? local.statusSuccess
            : local.statusWarning,
        ]}
      >
        <View
          style={[
            local.statusDot,
            {
              backgroundColor: plantillaCompleta
                ? COLORS.primary
                : COLORS.warning,
            },
          ]}
        />

        <Text
          style={[
            local.statusText,
            {
              color: plantillaCompleta
                ? COLORS.primary
                : COLORS.warning,
            },
          ]}
        >
          {plantillaCompleta
            ? 'Plantilla titular completa'
            : `Faltan ${jugadoresFaltantes} ${
                jugadoresFaltantes === 1
                  ? 'jugador'
                  : 'jugadores'
              }`}
        </Text>
      </View>

      <View style={local.cardFooter}>
        <Text style={local.detailLink}>
          Ver detalle del equipo
        </Text>

        <Text style={local.detailLink}>→</Text>
      </View>
    </Pressable>
  );
}

// ==========================================
// COMPONENTE: TARJETA DE ESTADÍSTICAS
// ==========================================

type StatProps = {
  value: number;
  label: string;
};

function StatCard({
  value,
  label,
}: StatProps) {
  return (
    <View style={local.stat}>
      <Text style={local.statNumber}>
        {value}
      </Text>

      <Text style={local.statLabel}>
        {label}
      </Text>
    </View>
  );
}

// ==========================================
// PANTALLA PRINCIPAL
// ==========================================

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

  const [propietarioDatos, setPropietarioDatos] =
    useState<string | null>(null);

  const [cargandoEquipos, setCargandoEquipos] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [intento, setIntento] = useState(0);

  const [busqueda, setBusqueda] =
    useState('');

  const [filtro, setFiltro] =
    useState<FiltroModalidad>('todos');

  // ========================================
  // CARGA Y ACTUALIZACIÓN DE EQUIPOS
  // ========================================

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      if (!listo || !userId) {
        setEquipos([]);
        setPropietarioDatos(null);
        setError(null);
        setCargandoEquipos(false);

        return;
      }

      setCargandoEquipos(true);
      setError(null);

      async function cargarEquipos() {
        try {
          if (!userId) {
            return;
          }

          const datos =
            await repository.listarMisEquipos(userId);

          if (!activo) {
            return;
          }

          const ordenados = [...datos].sort(
            (a, b) => {
              const prioridadA =
                a.capitanId === userId ? 0 : 1;

              const prioridadB =
                b.capitanId === userId ? 0 : 1;

              if (prioridadA !== prioridadB) {
                return prioridadA - prioridadB;
              }

              return (
                new Date(b.creadoEn).getTime() -
                new Date(a.creadoEn).getTime()
              );
            }
          );

          setEquipos(ordenados);
          setPropietarioDatos(userId);
        } catch (e: unknown) {
          if (activo) {
            setError(mensajeError(e));
          }
        } finally {
          if (activo) {
            setCargandoEquipos(false);
          }
        }
      }

      void cargarEquipos();

      return () => {
        activo = false;
      };
    }, [
      repository,
      userId,
      listo,
      intento,
    ])
  );

  // Evita mostrar datos de una sesión anterior.
  const misEquipos = useMemo(
    () =>
      propietarioDatos === userId
        ? equipos
        : [],
    [equipos, propietarioDatos, userId]
  );

  // ========================================
  // ESTADÍSTICAS
  // ========================================

  const estadisticas = useMemo(() => {
    const capitanias = misEquipos.filter(
      (equipo) => equipo.capitanId === userId
    ).length;

    const jugadoresUnicos = new Set(
      misEquipos.flatMap((equipo) =>
        equipo.integrantes
          .filter((integrante) => integrante.activo)
          .map((integrante) => integrante.playerId)
      )
    ).size;

    return {
      total: misEquipos.length,
      capitanias,
      jugadores: jugadoresUnicos,
    };
  }, [misEquipos, userId]);

  // ========================================
  // BÚSQUEDA Y FILTROS
  // ========================================

  const equiposFiltrados = useMemo(() => {
    const texto = normalizar(busqueda);

    return misEquipos.filter((equipo) => {
      const coincideNombre =
        normalizar(equipo.nombre).includes(texto);

      const coincideModalidad =
        filtro === 'todos' ||
        equipo.modalidad === filtro;

      return coincideNombre && coincideModalidad;
    });
  }, [misEquipos, busqueda, filtro]);

  const limpiarFiltros = useCallback(() => {
    setBusqueda('');
    setFiltro('todos');
  }, []);

  const actualizar = useCallback(() => {
    setIntento((valor) => valor + 1);
  }, []);

  // ========================================
  // NAVEGACIÓN
  // ========================================

  const irACrear = useCallback(() => {
    router.push('/equipos/crear' as Href);
  }, [router]);

  const irAUnirse = useCallback(() => {
    router.push('/equipos/unirse' as Href);
  }, [router]);

  const irADetalle = useCallback(
    (teamId: string) => {
      router.push({
        pathname: '/equipos/[id]',
        params: { id: teamId },
      } as Href);
    },
    [router]
  );

  const volver = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as Href);
    }
  }, [router]);

  // ========================================
  // ESTADO: PREPARANDO SESIÓN
  // ========================================

  if (cargando) {
    return (
      <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={local.loadingText}>
            Preparando tus equipos...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ========================================
  // ESTADO: SIN SESIÓN O ERROR
  // ========================================

  if (!listo || !userId) {
    return (
      <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
        <View style={[s.content, local.sessionError]}>
          <Text style={s.eyebrow}>
            PELOTAYA · EQUIPOS
          </Text>

          <Text style={s.title}>
            Mis equipos
          </Text>

          <View style={local.errorBox}>
            <Text style={local.errorTitle}>
              No pudimos preparar tu sesión
            </Text>

            <Text style={local.errorText}>
              {errorSesion ??
                'Debes iniciar sesión para continuar.'}
            </Text>
          </View>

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
  // PANTALLA PRINCIPAL
  // ========================================

  return (
    <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
      <FlatList
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          local.listContent,
        ]}
        data={equiposFiltrados}
        keyExtractor={(item) => item.id}
        refreshing={cargandoEquipos}
        onRefresh={actualizar}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}

        ListHeaderComponent={
          <View style={local.headerContent}>

            {/* Navegación superior */}
            <View style={local.topBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver"
                onPress={volver}
                style={local.backButton}
              >
                <Text style={local.backText}>
                  ‹ Volver
                </Text>
              </Pressable>

              <View style={local.brandBadge}>
                <Text style={local.brandText}>
                  PELOTAYA
                </Text>
              </View>
            </View>

            {/* Encabezado */}
            <View style={local.hero}>
              <Text style={s.eyebrow}>
                TU COMUNIDAD DEPORTIVA
              </Text>

              <Text style={local.heroTitle}>
                Mis equipos
              </Text>

              <Text style={local.heroDescription}>
                Construye tu equipo, reúne a tus
                compañeros y prepárate para competir.
              </Text>
            </View>

            {/* Estadísticas */}
            <View style={local.stats}>
              <StatCard
                value={estadisticas.total}
                label="Equipos"
              />

              <StatCard
                value={estadisticas.capitanias}
                label="Capitanías"
              />

              <StatCard
                value={estadisticas.jugadores}
                label="Jugadores"
              />
            </View>

            {/* Acciones principales */}
            <View style={local.actions}>
              <PrimaryButton
                label="+ Crear equipo"
                onPress={irACrear}
              />

              <PrimaryButton
                label="Unirme con código"
                variant="secondary"
                onPress={irAUnirse}
              />
            </View>

            {/* Buscador */}
            <View style={local.searchContainer}>
              <Text style={local.searchIcon}>
                ⌕
              </Text>

              <TextInput
                value={busqueda}
                onChangeText={setBusqueda}
                placeholder="Buscar mis equipos..."
                placeholderTextColor={COLORS.muted}
                style={local.searchInput}
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel="Buscar equipos"
              />

              {busqueda.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                  onPress={() => setBusqueda('')}
                  hitSlop={10}
                >
                  <Text style={local.clearSearch}>
                    ×
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Filtros */}
            <View style={local.filters}>
              {FILTROS.map((item) => {
                const seleccionado =
                  filtro === item.value;

                return (
                  <Pressable
                    key={String(item.value)}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: seleccionado,
                    }}
                    onPress={() =>
                      setFiltro(item.value)
                    }
                    style={[
                      local.filterButton,
                      seleccionado &&
                        local.filterActive,
                    ]}
                  >
                    <Text
                      style={[
                        local.filterText,
                        seleccionado &&
                          local.filterTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Título de resultados */}
            <View style={local.sectionHeader}>
              <Text style={s.heading}>
                Tus equipos
              </Text>

              <Text
                style={local.results}
                accessibilityLiveRegion="polite"
              >
                {equiposFiltrados.length}
                {equiposFiltrados.length === 1
                  ? ' equipo'
                  : ' equipos'}
              </Text>
            </View>

            {/* Error de carga */}
            {error && (
              <View style={local.errorBox}>
                <Text style={local.errorTitle}>
                  No se pudieron actualizar
                  los equipos
                </Text>

                <Text style={local.errorText}>
                  {error}
                </Text>

                <PrimaryButton
                  label="Reintentar"
                  variant="secondary"
                  disabled={cargandoEquipos}
                  onPress={actualizar}
                />
              </View>
            )}
          </View>
        }

        // Tarjetas de equipos
        renderItem={({ item }) => (
          <EquipoCard
            key={`${item.id}:${item.escudoUrl ?? ''}`}
            equipo={item}
            userId={userId}
            onPress={() => irADetalle(item.id)}
          />
        )}

        // Estados de lista vacía
        ListEmptyComponent={
          cargandoEquipos ? (
            <View style={local.emptyLoading}>
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
              />

              <Text style={local.loadingText}>
                Cargando equipos...
              </Text>
            </View>
          ) : error ? undefined : (
            <EmptyState
              title={
                misEquipos.length > 0
                  ? 'No encontramos equipos'
                  : 'Tu equipo empieza aquí'
              }
              message={
                misEquipos.length > 0
                  ? 'Prueba con otro nombre o cambia los filtros.'
                  : 'Crea tu primer equipo o únete a uno mediante un código de invitación.'
              }
              actionLabel={
                misEquipos.length > 0
                  ? 'Limpiar filtros'
                  : 'Crear mi equipo'
              }
              onAction={
                misEquipos.length > 0
                  ? limpiarFiltros
                  : irACrear
              }
            />
          )
        }

        ListFooterComponent={
          equiposFiltrados.length > 0 ? (
            <View style={local.footer}>
              <Text style={local.footerText}>
                El próximo campeón puede ser tu equipo.
              </Text>

              <Text style={local.footerBrand}>
                PELOTAYA
              </Text>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

// ==========================================
// ESTILOS VISUALES
// ==========================================

const local = StyleSheet.create({
  listContent: {
    paddingTop: 12,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
  },

  sessionError: {
    gap: 16,
  },

  headerContent: {
    gap: 18,
    marginBottom: 16,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  backButton: {
    paddingVertical: 10,
    paddingRight: 16,
  },

  backText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },

  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.primaryDark,
  },

  brandText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  hero: {
    gap: 8,
    paddingVertical: 8,
  },

  heroTitle: {
    color: COLORS.white,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
  },

  heroDescription: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 23,
  },

  stats: {
    flexDirection: 'row',
    gap: 8,
  },

  stat: {
    flex: 1,
    paddingVertical: 18,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 6,
  },

  statNumber: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
  },

  statLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  actions: {
    gap: 10,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 10,
    minHeight: 54,
  },

  searchIcon: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '600',
  },

  searchInput: {
    flex: 1,
    color: COLORS.white,
    fontSize: 15,
    paddingVertical: 14,
  },

  clearSearch: {
    color: COLORS.muted,
    fontSize: 25,
    fontWeight: '600',
  },

  filters: {
    flexDirection: 'row',
    gap: 8,
  },

  filterButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },

  filterActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
  },

  filterTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  results: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  card: {
    padding: 16,
    marginBottom: 14,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },

  cardPressed: {
    opacity: 0.8,
    borderColor: COLORS.primary,
  },

  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  shield: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: COLORS.primaryDark,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  shieldImage: {
    width: '100%',
    height: '100%',
  },

  shieldText: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
  },

  grow: {
    flex: 1,
    gap: 5,
  },

  teamName: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },

  teamDescription: {
    color: COLORS.muted,
    fontSize: 13,
  },

  roleBadge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  captainBadge: {
    backgroundColor: COLORS.primaryDark,
  },

  memberBadge: {
    backgroundColor: COLORS.border,
  },

  roleText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  memberText: {
    color: COLORS.muted,
  },

  chevron: {
    color: COLORS.primary,
    fontSize: 30,
    fontWeight: '400',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  smallLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  progressNumber: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    borderRadius: 10,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 7,
  },

  statusSuccess: {
    backgroundColor: COLORS.successBackground,
  },

  statusWarning: {
    backgroundColor: COLORS.warningBackground,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },

  detailLink: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },

  emptyLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 12,
  },

  errorBox: {
    padding: 16,
    backgroundColor: '#301D1D',
    borderWidth: 1,
    borderColor: '#693333',
    borderRadius: 14,
    gap: 10,
  },

  errorTitle: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '800',
  },

  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    lineHeight: 20,
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
  },

  footerBrand: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
  },
});