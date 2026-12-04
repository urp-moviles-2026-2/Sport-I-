
// ======================================================
// PELOTAYA - CONTRATO DE DATOS COMPARTIDO V1.0
// Responsable: Integrante 1
// ======================================================

export type ID = string;
export type FechaISO = string;

// ======================================================
// 1. TIPOS GENERALES
// ======================================================

export type RolUsuario =
  | 'pelotero'
  | 'organizador';

export type Modalidad = 5 | 7;

export type EstadoTorneo =
  | 'borrador'
  | 'inscripciones_abiertas'
  | 'inscripciones_cerradas'
  | 'llaves_generadas'
  | 'en_competicion'
  | 'finalizado'
  | 'cancelado';

export type EstadoInscripcion =
  | 'pendiente'
  | 'aprobada'
  | 'rechazada';

export type EstadoPartido =
  | 'pendiente'
  | 'en_juego'
  | 'finalizado';

export type TipoDesempate =
  | 'penales'
  | 'tiempo_extra'
  | 'gol_de_oro';

export type EstadoInvitacion =
  | 'pendiente'
  | 'aceptada'
  | 'rechazada'
  | 'expirada'
  | 'revocada';

// ======================================================
// 2. PERFIL Y JUGADORES
// ======================================================

export interface PerfilUsuario {
  id: ID;
  nombre: string;
  avatarUrl: string | null;
}

export interface Jugador {
  id: ID;

  // null cuando es un jugador invitado
  userId: ID | null;

  nombre: string;
  avatarUrl: string | null;

  // Momento desde el cual acumula estadisticas
  vinculadoEn: FechaISO | null;
}

// ======================================================
// 3. EQUIPOS PERMANENTES
// ======================================================

export interface Equipo {
  id: ID;
  nombre: string;
  modalidad: Modalidad;
  escudoUrl: string | null;
  capitanId: ID; // ID de la cuenta de usuario
  creadoEn: FechaISO;
}

export interface IntegranteEquipo {
  id: ID;
  teamId: ID;
  playerId: ID;
  dorsal: number;
  posicion: string | null;
  activo: boolean;
}

export interface EquipoDetalle extends Equipo {
  integrantes: Array<
    IntegranteEquipo & {
      jugador: Jugador;
    }
  >;
}

// ======================================================
// 4. INVITACIONES
// ======================================================

export interface InvitacionEquipo {
  id: ID;
  teamId: ID;
  creadoPor: ID;
  codigo: string;

  // null si es un codigo compartido
  destinatarioId: ID | null;

  estado: EstadoInvitacion;
  creadoEn: FechaISO;
  expiraEn: FechaISO;
  maxUsos: number;
  usos: number;
}

export interface TransferenciaCapitania {
  id: ID;
  teamId: ID;
  capitanActualId: ID;
  nuevoCapitanId: ID;
  estado: 'pendiente' | 'aceptada' | 'rechazada';
  creadoEn: FechaISO;
}

// ======================================================
// 5. TORNEOS
// ======================================================

export interface Torneo {
  id: ID;
  organizadorId: ID;

  nombre: string;
  descripcion: string;
  imagenUrl: string | null;

  modalidad: Modalidad;
  formato: 'eliminacion_directa';
  maxEquipos: 4 | 8 | 16 | 32;
  maxSuplentes: number;

  duracionMinutos: number;
  reglaDesempate: TipoDesempate;

  distrito: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;

  precioInscripcion: number;
  premio: string;
  reglamento: string;

  fechaInicio: FechaISO;
  cierreInscripciones: FechaISO;

  estado: EstadoTorneo;

  campeonRegistrationId: ID | null;

  creadoEn: FechaISO;
}

// ======================================================
// 6. INSCRIPCIONES
// ======================================================

export interface Inscripcion {
  id: ID;
  tournamentId: ID;
  teamId: ID;
  capitanId: ID;

  // Copia historica de los datos del equipo
  nombreEquipo: string;
  escudoUrl: string | null;
  modalidad: Modalidad;

  estado: EstadoInscripcion;
  fechaInscripcion: FechaISO;
}

// Plantilla historica de un torneo.
// No cambia al editar el equipo permanente.

export interface ParticipanteTorneo {
  id: ID;
  registrationId: ID;
  playerId: ID;

  // Cuenta vinculada al confirmar la plantilla
  userId: ID | null;

  nombre: string;
  dorsal: number;
  esTitular: boolean;
}

export interface InscripcionDetalle extends Inscripcion {
  jugadores: ParticipanteTorneo[];
}

// ======================================================
// 7. PARTIDOS Y LLAVES
// ======================================================

export interface Partido {
  id: ID;
  tournamentId: ID;

  // 1 = primera ronda
  ronda: number;
  orden: number;

  localRegistrationId: ID | null;
  visitanteRegistrationId: ID | null;

  golesLocal: number;
  golesVisitante: number;

  penalesLocal: number | null;
  penalesVisitante: number | null;

  ganadorRegistrationId: ID | null;

  siguientePartidoId: ID | null;
  siguientePosicion: 'local' | 'visitante' | null;

  arbitroId: ID | null;

  estado: EstadoPartido;

  fechaProgramada: FechaISO | null;
  finalizadoEn: FechaISO | null;
}

export interface ParticipacionPartido {
  id: ID;
  matchId: ID;
  registrationPlayerId: ID;
  participo: boolean;
}

// ======================================================
// 8. ACONTECIMIENTOS DE PARTIDOS
// ======================================================

export type TipoEventoPartido =
  | 'gol'
  | 'tarjeta_amarilla'
  | 'tarjeta_roja';

export interface EventoPartido {
  id: ID;
  matchId: ID;
  registrationPlayerId: ID;
  registrationId: ID;

  tipo: TipoEventoPartido;
  minuto: number;

  // Solo se utiliza cuando el evento es un gol
  asistidorRegistrationPlayerId: ID | null;

  registradoPor: ID;
  creadoEn: FechaISO;
}

// ======================================================
// 9. ESTADISTICAS
// ======================================================

export interface EstadisticaJugador {
  playerId: ID;
  userId: ID | null;
  nombre: string;

  partidos: number;
  goles: number;
  asistencias: number;
  victorias: number;
  derrotas: number;

  amarillas: number;
  rojas: number;

  puntosMvp: number;
}

export interface EstadisticasPerfil {
  userId: ID;

  partidos: number;
  goles: number;
  asistencias: number;
  victorias: number;
  derrotas: number;

  torneosParticipados: number;
  titulos: number;
  elo: number;
}

export interface EstadisticasTorneo {
  tournamentId: ID;

  equipos: number;
  jugadores: number;
  partidosTotales: number;
  partidosJugados: number;
  golesTotales: number;
  promedioGoles: number;
  tarjetasAmarillas: number;
  tarjetasRojas: number;

  goleadores: EstadisticaJugador[];
  asistidores: EstadisticaJugador[];
  rankingMvp: EstadisticaJugador[];

  campeonRegistrationId: ID | null;
  subcampeonRegistrationId: ID | null;
}

// ======================================================
// 10. ELO
// ======================================================

export interface MovimientoElo {
  id: ID;
  userId: ID;
  matchId: ID;

  eloAnterior: number;
  eloNuevo: number;
  variacion: number;

  creadoEn: FechaISO;
}

// ======================================================
// 11. INSIGNIAS
// ======================================================

export type TipoInsignia =
  | 'campeon'
  | 'goleador'
  | 'asistidor'
  | 'mvp'
  | 'hat_trick'
  | 'racha_victorias';

export interface InsigniaUsuario {
  id: ID;
  userId: ID;
  tipo: TipoInsignia;

  nombre: string;
  descripcion: string;

  tournamentId: ID | null;
  matchId: ID | null;

  obtenidoEn: FechaISO;
}

// ======================================================
// 12. NOTIFICACIONES
// ======================================================

export interface Notificacion {
  id: ID;
  userId: ID;

  tipo:
    | 'invitacion_equipo'
    | 'transferencia_capitania'
    | 'inscripcion_aprobada'
    | 'inscripcion_rechazada'
    | 'partido_programado'
    | 'insignia_obtenida'
    | 'solicitud_organizador';

  titulo: string;
  mensaje: string;
  referenciaId: ID | null;

  leida: boolean;
  creadoEn: FechaISO;
}
