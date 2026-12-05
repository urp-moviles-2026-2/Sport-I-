import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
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

import type {
  Torneo,
  EstadoTorneo,
  InscripcionDetalle,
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

const DESEMPATES = {
  penales: 'Penales',
  tiempo_extra: 'Tiempo extra',
  gol_de_oro: 'Gol de oro',
};

function fecha(valor: string) {
  return new Date(valor).toLocaleString('es-PE');
}

export default function DetalleTorneoScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    rolActivo,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneo, setTorneo] =
    useState<Torneo | null>(null);

  const [inscripciones, setInscripciones] =
    useState<InscripcionDetalle[]>([]);

  const [confirmados, setConfirmados] = useState(0);
  const [ocupado, setOcupado] = useState(true);
  const [errorImagen, setErrorImagen] = useState(false);
  const [intento, setIntento] = useState(0);
  const [verTodas,setVerTodas]=useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setTorneo(null);
      setInscripciones([]);
      setConfirmados(0);
      setError(null);
      setErrorImagen(false);

      if (!listo || !id) {
        setOcupado(false);
        return;
      }

      setOcupado(true);

      async function cargar() {
        try {
          const datos =
            await repository.obtenerTorneo(id);

          const solicitudes =
            await repository.listarInscripciones(id);

          const equipos =
            datos.estado === 'borrador' ||
            datos.estado === 'cancelado'
              ? []
              : await repository.obtenerEquiposConfirmados(id);

          if (activo) {
            setTorneo(datos);
            setInscripciones(solicitudes);
            setConfirmados(equipos.length);
          }
        } catch (e: unknown) {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudo cargar el torneo.'
            );
          }
        } finally {
          if (activo) setOcupado(false);
        }
      }

      void cargar();

      return () => {
        activo = false;
      };
    }, [repository, listo, id, intento])
  );

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/explorar-torneos' as Href);
    }
  }

  if (cargando || (listo && ocupado)) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Cargando torneo...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !torneo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Detalle del torneo
          </Text>

          <Text style={local.error}>
            {errorSesion ??
              error ??
              (!listo
                ? 'Debes iniciar sesión.'
                : 'Torneo no disponible.')}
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

  const esOrganizador =
    puedeOrganizar &&
    torneo.organizadorId === userId;

  const abiertas =
    torneo.estado === 'inscripciones_abiertas' &&
    new Date(torneo.cierreInscripciones).getTime() >
      Date.now();

  const cupos = Math.max(
    0,
    torneo.maxEquipos - confirmados
  );

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, local.content]}
      >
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
        </View>

        <Text style={local.green}>
          FÚTBOL {torneo.modalidad} · ELIMINACIÓN DIRECTA
        </Text>

        <Text style={local.title}>
          {torneo.nombre}
        </Text>

        <Text style={s.subtitle}>
          {torneo.descripcion}
        </Text>

        <View style={local.status}>
          <Text style={local.green}>
            {torneo.estado === 'inscripciones_abiertas' &&
            !abiertas
              ? 'Plazo de inscripción vencido'
              : ESTADOS[torneo.estado]}
          </Text>
        </View>

        <View style={local.stats}>
          <View style={local.stat}>
            <Text style={local.number}>
              {confirmados}/{torneo.maxEquipos}
            </Text>

            <Text style={local.muted}>
              Confirmados
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {cupos}
            </Text>

            <Text style={local.muted}>
              Cupos restantes
            </Text>
          </View>
        </View>

        <View style={local.progress}>
          <View
            style={[
              local.progressFill,
              {
                width: `${Math.min(
                  100,
                  (confirmados / torneo.maxEquipos) * 100
                )}%`,
              },
            ]}
          />
        </View>

        <View style={local.card}>
          <Text style={s.heading}>
            Información del torneo
          </Text>

          <Text style={local.info}>
            📍 Distrito: {torneo.distrito}
          </Text>

          <Text style={local.info}>
            Dirección: {torneo.direccion}
          </Text>

          <Text style={local.info}>
            📅 Inicio: {fecha(torneo.fechaInicio)}
          </Text>

          <Text style={local.info}>
            Cierre de inscripciones:
            {' '}{fecha(torneo.cierreInscripciones)}
          </Text>

          <Text style={local.info}>
            Duración: {torneo.duracionMinutos} minutos
          </Text>

          <Text style={local.info}>
            Titulares: {torneo.modalidad}
          </Text>

          <Text style={local.info}>
            Máximo de suplentes: {torneo.maxSuplentes}
          </Text>

          <Text style={local.info}>
            Desempate: {DESEMPATES[torneo.reglaDesempate]}
          </Text>
        </View>

        <View style={local.card}>
          <Text style={s.heading}>
            Inscripción y premios
          </Text>

          <Text style={local.muted}>
            Precio por equipo
          </Text>

          <Text style={local.price}>
            {torneo.precioInscripcion === 0
              ? 'Gratis'
              : `S/ ${torneo.precioInscripcion.toFixed(2)}`}
          </Text>

          <Text style={s.subtitle}>
            Precio informativo. La aplicación no
            realiza cobros.
          </Text>

          <View style={local.separator} />

          <Text style={local.green}>
            🏆 Premio del torneo
          </Text>

          <Text style={local.info}>
            {torneo.premio || 'Por definir'}
          </Text>
        </View>

        <View style={local.card}>
          <Text style={s.heading}>
            Reglamento
          </Text>

          <Text style={local.info}>
            {torneo.reglamento}
          </Text>
        </View>

        {rolActivo === 'pelotero' && abiertas && cupos > 0 && (
          <PrimaryButton
            label="Inscribir mi equipo"
            onPress={() =>
              router.push(
                `/explorar-torneos/inscribir?id=${encodeURIComponent(
                  torneo.id
                )}` as Href
              )
            }
          />
        )}

        {!abiertas && (
          <Text style={local.warning}>
            Actualmente no se aceptan nuevas inscripciones.
          </Text>
        )}

        {abiertas && cupos === 0 && (
          <Text style={local.warning}>
            El torneo alcanzó su capacidad máxima.
          </Text>
        )}

        {esOrganizador && (
          <PrimaryButton
            label="Administrar torneo"
            variant="secondary"
            onPress={() =>
              router.push({pathname:'/competicion',params:{tid:torneo.id}})
            }
          />
        )}

        <Text style={s.heading}>
          {esOrganizador
            ? 'Inscripciones registradas'
            : 'Mis inscripciones'}
        </Text>

        {inscripciones.length === 0 && (
          <View style={local.card}>
            <Text style={s.subtitle}>
              No hay inscripciones para mostrar.
            </Text>
          </View>
        )}

        {inscripciones.slice(0,verTodas?undefined:4).map((item) => (
          <View key={item.id} style={local.card}>
            <Text style={local.teamName}>
              {item.nombreEquipo}
            </Text>

            <Text
              style={{
                color:
                  item.estado === 'aprobada'
                    ? '#A3E635'
                    : item.estado === 'rechazada'
                      ? '#F87171'
                      : '#FBBF24',
                fontWeight: '700',
              }}
            >
              {item.estado === 'aprobada'
                ? '✓ Inscripción aprobada'
                : item.estado === 'rechazada'
                  ? 'Inscripción rechazada'
                  : 'Pendiente de aprobación'}
            </Text>

            <Text style={s.subtitle}>
              {item.jugadores.length} jugadores inscritos
            </Text>
          </View>
        ))}

        {inscripciones.length>4&&<PrimaryButton variant="secondary" label={verTodas?"Ver menos":"Ver todas las inscripciones"} onPress={()=>setVerTodas(v=>!v)}/>}
        <PrimaryButton
          label="Actualizar información"
          variant="secondary"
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
    gap: 12,
  },
  banner: {
    height: 190,
    borderRadius: 22,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  trophy: {
    fontSize: 80,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  status: {
    backgroundColor: '#263D20',
    padding: 14,
    borderRadius: 12,
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#19231B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#304032',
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
    fontSize: 13,
  },
  progress: {
    height: 9,
    backgroundColor: '#304032',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#A3E635',
    borderRadius: 10,
  },
  card: {
    backgroundColor: '#19231B',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#304032',
    padding: 18,
    gap: 12,
  },
  info: {
    color: '#D5DFD7',
    lineHeight: 22,
    fontSize: 14,
  },
  price: {
    color: '#A3E635',
    fontSize: 30,
    fontWeight: '900',
  },
  separator: {
    height: 1,
    backgroundColor: '#304032',
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  warning: {
    color: '#FBBF24',
    lineHeight: 22,
  },
  error: {
    color: '#F87171',
  },
});