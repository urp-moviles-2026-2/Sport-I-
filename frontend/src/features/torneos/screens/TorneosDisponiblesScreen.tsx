import { useCallback, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
  Image,
} from 'react-native';

import {
  useFocusEffect,
  useRouter,
  type Href,
} from 'expo-router';

import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import type {
  Torneo,
  Modalidad,
} from '@/contracts/pelotaya';

import { useTorneosRepository } from '../repository';
import { ordenarPorDistrito, mismoDistrito } from '@/features/descubrimiento/distritos';
import { useSesion } from '@/context/SesionContext';

type FiltroModalidad = 'todos' | Modalidad;

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatearFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString('es-PE');
}

function TorneoCard({
  torneo,
  onPress,
}: {
  torneo: Torneo;
  onPress: () => void;
}) {
  const [errorImagen, setErrorImagen] = useState(false);

  return (
    <View style={local.card}>
      <View style={local.banner}>
        {torneo.imagenUrl && !errorImagen ? (
          <Image
            source={{ uri: torneo.imagenUrl }}
            style={local.image}
            onError={() => setErrorImagen(true)}
          />
        ) : (
          <Image source={require('@/assets/images/pelotaya/player.png')} style={local.image} resizeMode="cover"/>
        )}

        <View style={local.modalityBadge}>
          <Text style={local.green}>
            FÚTBOL {torneo.modalidad}
          </Text>
        </View>
      </View>

      <View style={local.cardContent}>
        <Text style={local.green}>
          {torneo.estado==='inscripciones_abiertas' && new Date(torneo.cierreInscripciones).getTime()>Date.now() ? '● INSCRIPCIONES ABIERTAS' : torneo.estado==='inscripciones_abiertas' ? 'PLAZO VENCIDO' : torneo.estado.replace(/_/g,' ').toUpperCase()}
        </Text>

        <Text style={local.cardTitle}>
          {torneo.nombre}
        </Text>

        <Text style={s.subtitle} numberOfLines={2}>
          {torneo.descripcion}
        </Text>

        <View style={local.separator} />

        <Text style={local.info}>
          📍 {torneo.distrito}
        </Text>

        <Text style={local.info}>
          📅 Inicio: {formatearFecha(torneo.fechaInicio)}
        </Text>

        <Text style={local.info}>
          👥 Capacidad: {torneo.maxEquipos} equipos
        </Text>

        <Text style={local.info}>
          ⚽ Eliminación directa
        </Text>

        <View style={local.priceRow}>
          <View>
            <Text style={local.muted}>
              Inscripción por equipo
            </Text>

            <Text style={local.price}>
              {torneo.precioInscripcion === 0
                ? 'Gratis'
                : `S/ ${torneo.precioInscripcion.toFixed(2)}`}
            </Text>
          </View>

          {torneo.premio !== '' && (
            <View style={local.prize}>
              <Text style={local.muted}>
                Premio
              </Text>

              <Text
                style={local.green}
                numberOfLines={2}
              >
                {torneo.premio}
              </Text>
            </View>
          )}
        </View>

        <PrimaryButton
          label="Ver torneo"
          onPress={onPress}
        />
      </View>
    </View>
  );
}

export default function TorneosDisponiblesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {usuario}=useSesion();
  const distrito=usuario?.distrito??'';
  const [soloZona,setSoloZona]=useState(false);

  const {
    repository,
    listo,
    cargando,
    puedeOrganizar,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneos, setTorneos] = useState<Torneo[]>([]);
  const [busqueda, setBusqueda] = useState('');

  const [filtro, setFiltro] =
    useState<FiltroModalidad>('todos');

  const [cargandoDatos, setCargandoDatos] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      if (!listo) {
        setTorneos([]);
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);
      setError(null);

      repository
        .listarTorneosDisponibles()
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
    }, [repository, listo, intento])
  );

  const resultados = useMemo(() => {
    const consulta = normalizar(busqueda);

    return ordenarPorDistrito(torneos,distrito).filter((torneo) => {
      const coincideModalidad =
        filtro === 'todos' ||
        torneo.modalidad === filtro;

      const coincideBusqueda = normalizar(
        `${torneo.nombre} ${torneo.distrito} ${torneo.direccion}`
      ).includes(consulta);

      return coincideModalidad && coincideBusqueda && (!soloZona || mismoDistrito(torneo.distrito,distrito));
    });
  }, [torneos, busqueda, filtro, distrito, soloZona]);

  function actualizar() {
    setIntento((valor) => valor + 1);
  }

  const filtros: {
    valor: FiltroModalidad;
    texto: string;
  }[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 5, texto: 'Fútbol 5' },
    { valor: 7, texto: 'Fútbol 7' },
  ];

  return (
    <SafeAreaView style={[s.page, local.page]}>
      <ScrollView
        style={[s.scroll, local.scroll]}
        contentContainerStyle={[
          s.content,
          local.content,
          {
            paddingBottom: 32 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={true}
        scrollEnabled={true}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={cargandoDatos && listo}
            onRefresh={actualizar}
            colors={['#A3E635']}
            tintColor="#A3E635"
          />
        }
      >


        <Text style={s.eyebrow}>
          PELOTAYA · COMPETICIONES
        </Text>

        <Text style={local.title}>
          Explora torneos
        </Text>

        <Text style={s.subtitle}>
          Reúne a tu equipo, compite y demuestra
          tu talento en la cancha.
        </Text>

        {puedeOrganizar && listo && (
          <View style={local.organizer}>
            <Text style={local.cardTitle}>
              Organiza tu próximo torneo
            </Text>

            <Text style={s.subtitle}>
              Crea competiciones y administra
              las inscripciones.
            </Text>

            <PrimaryButton
              label="Mis torneos"
              onPress={() =>
                router.push('/gestion-torneos' as Href)
              }
            />
          </View>
        )}

        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar torneo o distrito..."
          placeholderTextColor="#94A398"
          style={local.input}
          autoCorrect={false}
        />

        {distrito ? <PrimaryButton label={soloZona?`Solo ${distrito} · ver todos`:`Filtrar mi distrito: ${distrito}`} variant="secondary" onPress={()=>setSoloZona(v=>!v)}/> : <PrimaryButton label="Elegir zona de juego" variant="secondary" onPress={()=>router.push('/zona')}/>}
        <View style={local.filters}>
          {filtros.map((item) => (
            <Pressable
              key={String(item.valor)}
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

        <View style={local.summary}>
          <Text style={local.number}>
            {resultados.length}
          </Text>

          <Text style={s.subtitle}>
            Torneos encontrados
          </Text>
        </View>

        {(error || errorSesion) && (
          <View style={local.errorBox}>
            <Text style={local.error}>
              {error || errorSesion}
            </Text>

            <PrimaryButton
              label="Reintentar"
              variant="secondary"
              onPress={actualizar}
            />
          </View>
        )}

        {cargando || cargandoDatos ? (
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />
        ) : !listo ? (
          <View style={local.empty}>
            <Text style={s.subtitle}>
              Inicia sesión para explorar los torneos.
            </Text>

            <PrimaryButton
              label="Iniciar sesión"
              onPress={() =>
                router.push('/login' as Href)
              }
            />
          </View>
        ) : resultados.length === 0 &&
          !error &&
          !errorSesion ? (
          <View style={local.empty}>
            <Text style={local.emptyIcon}>🏆</Text>

            <Text style={local.cardTitle}>
              No encontramos torneos
            </Text>

            <Text style={local.emptyText}>
              {busqueda || filtro !== 'todos'
                ? 'Prueba con otros filtros de búsqueda.'
                : 'Todavía no hay torneos con inscripciones abiertas.'}
            </Text>

            <PrimaryButton
              label="Limpiar filtros"
              variant="secondary"
              onPress={() => {
                setBusqueda('');
                setFiltro('todos');
                actualizar();
              }}
            />
          </View>
        ) : (
          resultados.map((torneo) => (
            <TorneoCard
              key={torneo.id}
              torneo={torneo}
              onPress={() =>
                router.push(
                  `/explorar-torneos/${encodeURIComponent(
                    torneo.id
                  )}` as Href
                )
              }
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  page: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    gap: 16,
    paddingBottom: 160,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },

  organizer: {
    backgroundColor: '#263D20',
    borderColor: '#638D36',
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },

  input: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 14,
    color: '#FFFFFF',
    fontSize: 15,
    padding: 16,
  },

  filters: {
    flexDirection: 'row',
    gap: 8,
  },

  filter: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#304032',
    backgroundColor: '#19231B',
  },

  filterActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },

  filterText: {
    color: '#94A398',
    fontWeight: '700',
  },

  filterTextActive: {
    color: '#101510',
  },

  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  number: {
    color: '#A3E635',
    fontSize: 26,
    fontWeight: '900',
  },

  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 20,
    overflow: 'hidden',
    flexShrink: 0,
  },

  banner: {
    height: 145,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  trophy: {
    fontSize: 64,
  },

  modalityBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#101510',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  cardContent: {
    padding: 18,
    gap: 12,
  },

  green: {
    color: '#A3E635',
    fontWeight: '800',
    fontSize: 12,
  },

  cardTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },

  separator: {
    height: 1,
    backgroundColor: '#304032',
  },

  info: {
    color: '#D5DFD7',
    fontSize: 14,
  },

  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  prize: {
    flex: 1,
    alignItems: 'flex-end',
  },

  price: {
    color: '#A3E635',
    fontSize: 25,
    fontWeight: '900',
  },

  muted: {
    color: '#94A398',
    fontSize: 12,
  },

  empty: {
    backgroundColor: '#19231B',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#304032',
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

  errorBox: {
    backgroundColor: '#301D1D',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },

  error: {
    color: '#F87171',
  },
});