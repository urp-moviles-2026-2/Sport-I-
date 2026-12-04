
import type {
  ID,
  Equipo,
  EquipoDetalle,
  InvitacionEquipo,
  InscripcionDetalle,
  ParticipanteTorneo,
  Torneo,
  Partido,
  EventoPartido,
  EstadisticasTorneo,
  EstadisticasPerfil,
  InsigniaUsuario,
  MovimientoElo,
} from './pelotaya';

// ===============================================
// REPOSITORIO DE EQUIPOS - INTEGRANTE 2
// ===============================================

export interface EquiposRepository {

  listarMisEquipos(
    userId: ID
  ): Promise<EquipoDetalle[]>;

  obtenerEquipo(
    teamId: ID
  ): Promise<EquipoDetalle>;

  crearEquipo(
    datos: Omit<Equipo, 'id' | 'creadoEn'>
  ): Promise<Equipo>;

  agregarInvitado(
    teamId: ID,
    nombre: string,
    dorsal: number
  ): Promise<void>;

  expulsarIntegrante(
    teamId: ID,
    integranteId: ID
  ): Promise<void>;

  generarInvitacion(
    teamId: ID
  ): Promise<InvitacionEquipo>;

  validarInvitacion(
    codigo: string
  ): Promise<InvitacionEquipo>;

  aceptarInvitacion(
    codigo: string,
    userId: ID
  ): Promise<void>;

  aceptarComoInvitado(
    codigo: string,
    nombre: string,
    dorsal: number
  ): Promise<void>;

  revocarInvitacion(
    invitacionId: ID
  ): Promise<void>;
}

// ===============================================
// REPOSITORIO DE TORNEOS - INTEGRANTE 2
// ===============================================

export interface TorneosRepository {

  listarTorneosDisponibles(): Promise<Torneo[]>;

  listarMisTorneos(
    organizadorId: ID
  ): Promise<Torneo[]>;

  obtenerTorneo(
    tournamentId: ID
  ): Promise<Torneo>;

  crearTorneo(
    datos: Omit<
      Torneo,
      'id' | 'creadoEn' | 'estado' |
      'campeonRegistrationId'
    >
  ): Promise<Torneo>;

  publicarTorneo(
    tournamentId: ID
  ): Promise<void>;

  cerrarInscripciones(
    tournamentId: ID
  ): Promise<void>;

  inscribirEquipo(
    tournamentId: ID,
    teamId: ID,
    jugadores: Array<
      Pick<
        ParticipanteTorneo,
        'playerId' | 'esTitular'
      >
    >
  ): Promise<InscripcionDetalle>;

  listarInscripciones(
    tournamentId: ID
  ): Promise<InscripcionDetalle[]>;

  aprobarInscripcion(
    registrationId: ID
  ): Promise<void>;

  rechazarInscripcion(
    registrationId: ID
  ): Promise<void>;

  obtenerEquiposConfirmados(
    tournamentId: ID
  ): Promise<InscripcionDetalle[]>;
}

// ===============================================
// REPOSITORIO DE COMPETICION - INTEGRANTE 3
// ===============================================

export interface CompeticionRepository {

  generarLlaves(
    tournamentId: ID
  ): Promise<Partido[]>;

  obtenerPartidos(
    tournamentId: ID
  ): Promise<Partido[]>;

  obtenerPartido(
    matchId: ID
  ): Promise<Partido>;

  iniciarTorneo(
    tournamentId: ID
  ): Promise<void>;

  iniciarPartido(
    matchId: ID
  ): Promise<void>;

  asignarArbitro(
    matchId: ID,
    userId: ID
  ): Promise<void>;

  registrarParticipacion(
    matchId: ID,
    registrationPlayerId: ID,
    participo: boolean
  ): Promise<void>;

  registrarEvento(
    datos: Omit<EventoPartido, 'id' | 'creadoEn'>
  ): Promise<EventoPartido>;

  eliminarEvento(
    eventoId: ID
  ): Promise<void>;

  finalizarPartido(
    matchId: ID,
    penales?: {
      local: number;
      visitante: number;
    }
  ): Promise<Partido>;
}

// ===============================================
// REPOSITORIO DE ESTADISTICAS - INTEGRANTE 3
// ===============================================

export interface EstadisticasRepository {

  obtenerEstadisticasTorneo(
    tournamentId: ID
  ): Promise<EstadisticasTorneo>;

  obtenerEstadisticasPerfil(
    userId: ID
  ): Promise<EstadisticasPerfil>;

  obtenerInsignias(
    userId: ID
  ): Promise<InsigniaUsuario[]>;

  obtenerHistorialElo(
    userId: ID
  ): Promise<MovimientoElo[]>;
}
