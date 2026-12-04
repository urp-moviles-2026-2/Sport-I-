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
  InscripcionDetalle,
  ParticipanteTorneo,
} from '@/contracts/pelotaya';

import { useTorneosRepository } from '../repository';

function JugadorCard({
  jugador,
  capitanId,
}: {
  jugador: ParticipanteTorneo;
  capitanId: string;
}) {
  return (
    <View style={local.player}>
      <View style={local.dorsalBox}>
        <Text style={local.dorsal}>
          {jugador.dorsal}
        </Text>
      </View>

      <View style={{ flex: 1, gap: 5 }}>
        <Text style={local.playerName}>
          {jugador.nombre}
        </Text>

        <Text style={local.muted}>
          {jugador.userId
            ? 'Jugador registrado'
            : 'Jugador invitado'}

          {jugador.userId === capitanId &&
            ' · Capitán de inscripción'}
        </Text>
      </View>
    </View>
  );
}

function EquipoConfirmadoCard({
  equipo,
  numero,
}: {
  equipo: InscripcionDetalle;
  numero: number;
}) {
  const [expandido, setExpandido] =
    useState(false);

  const [errorImagen, setErrorImagen] =
    useState(false);

  const titulares = equipo.jugadores
    .filter((item) => item.esTitular)
    .sort((a, b) => a.dorsal - b.dorsal);

  const suplentes = equipo.jugadores
    .filter((item) => !item.esTitular)
    .sort((a, b) => a.dorsal - b.dorsal);

  const registrados = equipo.jugadores.filter(
    (item) => item.userId !== null
  ).length;

  const invitados =
    equipo.jugadores.length - registrados;

  return (
    <View style={local.card}>
      <Text style={local.green}>
        EQUIPO {String(numero).padStart(2, '0')}
      </Text>

      <View style={local.teamHeader}>
        <View style={local.crest}>
          {equipo.escudoUrl && !errorImagen ? (
            <Image
              source={{ uri: equipo.escudoUrl }}
              style={local.image}
              onError={() => setErrorImagen(true)}
            />
          ) : (
            <Text style={local.initials}>
              {equipo.nombreEquipo
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          )}
        </View>

        <View style={{ flex: 1, gap: 5 }}>
          <Text style={local.heading}>
            {equipo.nombreEquipo}
          </Text>

          <Text style={local.green}>
            ✓ Participación confirmada
          </Text>

          <Text style={local.muted}>
            Fútbol {equipo.modalidad}
          </Text>
        </View>
      </View>

      <View style={local.stats}>
        <View style={local.stat}>
          <Text style={local.number}>
            {titulares.length}
          </Text>

          <Text style={local.muted}>
            Titulares
          </Text>
        </View>

        <View style={local.stat}>
          <Text style={local.number}>
            {suplentes.length}
          </Text>

          <Text style={local.muted}>
            Suplentes
          </Text>
        </View>

        <View style={local.stat}>
          <Text style={local.number}>
            {equipo.jugadores.length}
          </Text>

          <Text style={local.muted}>
            Total
          </Text>
        </View>
      </View>

      <Text style={local.muted}>
        {registrados} registrados
        {' · '}
        {invitados} invitados
      </Text>

      <PrimaryButton
        label={
          expandido
            ? 'Ocultar plantilla oficial'
            : 'Ver plantilla oficial'
        }
        variant="secondary"
        onPress={() => setExpandido((v) => !v)}
      />

      {expandido && (
        <View style={local.roster}>
          <Text style={local.green}>
            TITULARES
          </Text>

          {titulares.map((jugador) => (
            <JugadorCard
              key={jugador.id}
              jugador={jugador}
              capitanId={equipo.capitanId}
            />
          ))}

          <Text style={local.green}>
            SUPLENTES
          </Text>

          {suplentes.length === 0 && (
            <Text style={local.muted}>
              No hay suplentes registrados.
            </Text>
          )}

          {suplentes.map((jugador) => (
            <JugadorCard
              key={jugador.id}
              jugador={jugador}
              capitanId={equipo.capitanId}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function EquiposConfirmadosScreen() {
  const router = useRouter();

  const { id } =
    useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneo, setTorneo] =
    useState<Torneo | null>(null);

  const [equipos, setEquipos] =
    useState<InscripcionDetalle[]>([]);

  const [cargandoDatos, setCargandoDatos] =
    useState(true);

  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      setTorneo(null);
      setEquipos([]);
      setError('');

      if (
        !listo ||
        !puedeOrganizar ||
        !userId ||
        !id
      ) {
        setCargandoDatos(false);
        return;
      }

      setCargandoDatos(true);

      async function cargar() {
        try {
          const datos =
            await repository.obtenerTorneo(id);

          if (datos.organizadorId !== userId) {
            throw new Error(
              'No eres el organizador de este torneo.'
            );
          }

          const confirmados =
            await repository.obtenerEquiposConfirmados(
              id
            );

          if (activo) {
            setTorneo(datos);

            setEquipos(
              confirmados.filter(
                (item) =>
                  item.estado === 'aprobada'
              )
            );
          }
        } catch (e: unknown) {
          if (activo) {
            setError(
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar los equipos.'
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
    }, [
      repository,
      listo,
      puedeOrganizar,
      userId,
      id,
      intento,
    ])
  );

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/gestion-torneos' as Href);
    }
  }

  if (cargando || cargandoDatos) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator
            size="large"
            color="#A3E635"
          />

          <Text style={s.subtitle}>
            Cargando equipos confirmados...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!listo || !puedeOrganizar || !torneo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>
            Equipos confirmados
          </Text>

          <Text style={local.error}>
            {errorSesion ||
              error ||
              'No tienes acceso a esta competición.'}
          </Text>

          {listo && puedeOrganizar && id && (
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

  const totalJugadores = equipos.reduce(
    (total, equipo) =>
      total + equipo.jugadores.length,
    0
  );

  const cupos = Math.max(
    0,
    torneo.maxEquipos - equipos.length
  );

  const inscripcionesCerradas =
    torneo.estado === 'inscripciones_cerradas';

  const cantidadValida =
    [4, 8, 16, 32].includes(equipos.length);

  const capacidadCompleta =
    equipos.length === torneo.maxEquipos;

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
          label="‹ Volver"
          variant="secondary"
          onPress={volver}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · COMPETICIONES
        </Text>

        <Text style={local.title}>
          Equipos confirmados
        </Text>

        <View style={local.hero}>
          <Text style={local.green}>
            🏆 FÚTBOL {torneo.modalidad}
          </Text>

          <Text style={local.heading}>
            {torneo.nombre}
          </Text>

          <Text style={local.muted}>
            Eliminación directa
          </Text>

          <Text style={local.bigNumber}>
            {equipos.length}/{torneo.maxEquipos}
          </Text>

          <Text style={local.muted}>
            Equipos aprobados
          </Text>

          <View style={local.progress}>
            <View
              style={[
                local.progressFill,
                {
                  width: `${Math.min(
                    100,
                    (equipos.length / torneo.maxEquipos) * 100
                  )}%`,
                },
              ]}
            />
          </View>
        </View>

        <View style={local.stats}>
          <View style={local.stat}>
            <Text style={local.number}>
              {equipos.length}
            </Text>

            <Text style={local.muted}>
              Equipos
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {totalJugadores}
            </Text>

            <Text style={local.muted}>
              Jugadores
            </Text>
          </View>

          <View style={local.stat}>
            <Text style={local.number}>
              {cupos}
            </Text>

            <Text style={local.muted}>
              Cupos libres
            </Text>
          </View>
        </View>

        <View style={local.card}>
          <Text style={local.heading}>
            Preparación de la competición
          </Text>

          <Text
            style={
              inscripcionesCerradas
                ? local.green
                : local.warning
            }
          >
            {inscripcionesCerradas
              ? '✓ Inscripciones cerradas'
              : 'Estado: ' +
                torneo.estado.replace(/_/g, ' ')}
          </Text>

          <Text
            style={
              cantidadValida
                ? local.green
                : local.warning
            }
          >
            {cantidadValida
              ? '✓ Cantidad compatible con eliminación directa'
              : 'Se requieren 4, 8, 16 o 32 equipos para un cuadro completo.'}
          </Text>

          <Text style={local.muted}>
            {capacidadCompleta
              ? 'Se alcanzó la capacidad configurada.'
              : `Capacidad configurada: ${torneo.maxEquipos} equipos.`}
          </Text>

          <Text style={local.muted}>
            La generación de llaves y partidos
            se realizará desde el módulo de competición.
          </Text>
        </View>

        <Text style={s.heading}>
          Plantillas oficiales
        </Text>

        <Text style={s.subtitle}>
          Estas plantillas corresponden a las
          inscripciones aprobadas y no se modifican
          cuando cambia la composición del equipo.
        </Text>

        {equipos.length === 0 && (
          <View style={local.empty}>
            <Text style={local.emptyIcon}>
              🛡️
            </Text>

            <Text style={local.heading}>
              Aún no hay equipos confirmados
            </Text>

            <Text style={local.muted}>
              Aprueba las solicitudes de inscripción
              para visualizar los participantes.
            </Text>
          </View>
        )}

        {equipos.map((equipo, index) => (
          <EquipoConfirmadoCard
            key={equipo.id}
            equipo={equipo}
            numero={index + 1}
          />
        ))}

        {(
          torneo.estado === 'inscripciones_abiertas' ||
          torneo.estado === 'inscripciones_cerradas'
        ) && (
          <PrimaryButton
            label="Gestionar inscripciones"
            onPress={() =>
              router.push(
                `/gestion-torneos/inscripciones?id=${encodeURIComponent(
                  torneo.id
                )}` as Href
              )
            }
          />
        )}

        <PrimaryButton label="Abrir competición" onPress={() => router.push({pathname:"/competicion", params:{tid:torneo.id}})} />
        <PrimaryButton
          label="Actualizar equipos"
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
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
  },
  hero: {
    backgroundColor: '#263D20',
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
    lineHeight: 21,
  },
  muted: {
    color: '#94A398',
    fontSize: 12,
    lineHeight: 20,
  },
  bigNumber: {
    color: '#A3E635',
    fontSize: 44,
    fontWeight: '900',
  },
  progress: {
    height: 9,
    borderRadius: 10,
    backgroundColor: '#304032',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#A3E635',
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: '#101510',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 5,
  },
  number: {
    color: '#A3E635',
    fontSize: 25,
    fontWeight: '900',
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 18,
    padding: 16,
    gap: 14,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  crest: {
    width: 64,
    height: 64,
    backgroundColor: '#304A20',
    borderRadius: 16,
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
    fontSize: 24,
    fontWeight: '900',
  },
  roster: {
    backgroundColor: '#101510',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#304032',
    paddingBottom: 10,
  },
  dorsalBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dorsal: {
    color: '#A3E635',
    fontSize: 20,
    fontWeight: '900',
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  warning: {
    color: '#FBBF24',
    lineHeight: 21,
  },
  error: {
    color: '#F87171',
    lineHeight: 21,
  },
  empty: {
    backgroundColor: '#19231B',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyIcon: {
    fontSize: 50,
  },
});