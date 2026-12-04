import type {
  ID,
  Torneo,
  Equipo,
  InscripcionDetalle,
  ParticipanteTorneo,
} from "@/contracts/pelotaya";

import type { TorneosRepository } from "@/contracts/repositories";

import {
  obtenerBaseLocal,
  modificarBaseLocal,
  type LocalDatabase,
} from "../shared/localDatabase";

import { generarId, fechaActual } from "../shared/localStorage";

// ==========================================
// TIPOS Y CONTRATOS
// ==========================================

type DatosTorneo = Omit<
  Torneo,
  "id" | "creadoEn" | "estado" | "campeonRegistrationId"
>;

type DatosEdicionTorneo = Omit<DatosTorneo, "organizadorId">;

type JugadorSeleccionado = Pick<ParticipanteTorneo, "playerId" | "esTitular">;

export interface TorneosRepositoryExtendido extends TorneosRepository {
  editarTorneo(tournamentId: ID, datos: DatosEdicionTorneo): Promise<Torneo>;
}

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function buscarTorneo(db: LocalDatabase, tournamentId: ID): Torneo {
  const torneo = db.torneos.find((item) => item.id === tournamentId);

  if (!torneo) {
    throw new Error("El torneo no existe.");
  }

  return torneo;
}

function buscarEquipo(db: LocalDatabase, teamId: ID): Equipo {
  const equipo = db.equipos.find((item) => item.id === teamId);

  if (!equipo) {
    throw new Error("El equipo no existe.");
  }

  return equipo;
}

function buscarInscripcion(
  db: LocalDatabase,
  registrationId: ID,
): InscripcionDetalle {
  const inscripcion = db.inscripciones.find(
    (item) => item.id === registrationId,
  );

  if (!inscripcion) {
    throw new Error("La inscripción no existe.");
  }

  return inscripcion;
}

function validarDatosTorneo(datos: DatosTorneo): DatosTorneo {
  const nombre = datos.nombre.trim();
  const descripcion = datos.descripcion.trim();
  const distrito = datos.distrito.trim();
  const direccion = datos.direccion.trim();
  const premio = datos.premio.trim();
  const reglamento = datos.reglamento.trim();

  if (nombre.length < 3 || nombre.length > 80) {
    throw new Error("El nombre debe tener entre 3 y 80 caracteres.");
  }

  if (descripcion.length < 10) {
    throw new Error("La descripción debe tener al menos 10 caracteres.");
  }

  if (![5, 7].includes(datos.modalidad)) {
    throw new Error("Selecciona fútbol 5 o fútbol 7.");
  }

  if (datos.formato !== "eliminacion_directa") {
    throw new Error("Solo se admite el formato de eliminación directa.");
  }

  if (![4, 8, 16, 32].includes(datos.maxEquipos)) {
    throw new Error("El torneo debe admitir 4, 8, 16 o 32 equipos.");
  }

  if (
    !Number.isInteger(datos.maxSuplentes) ||
    datos.maxSuplentes < 0 ||
    datos.maxSuplentes > 99 - datos.modalidad
  ) {
    throw new Error("La cantidad de suplentes no es válida.");
  }

  if (!Number.isInteger(datos.duracionMinutos) || datos.duracionMinutos <= 0) {
    throw new Error(
      "La duración del partido debe ser un número entero positivo.",
    );
  }

  if (
    !["penales", "tiempo_extra", "gol_de_oro"].includes(datos.reglaDesempate)
  ) {
    throw new Error("Selecciona una regla de desempate válida.");
  }

  if (!distrito || !direccion) {
    throw new Error("Completa el distrito y la dirección del torneo.");
  }

  if (
    !Number.isFinite(datos.precioInscripcion) ||
    datos.precioInscripcion < 0
  ) {
    throw new Error("El precio de inscripción no es válido.");
  }

  if (!reglamento) {
    throw new Error("Debes ingresar el reglamento del torneo.");
  }

  if ((datos.latitud === null) !== (datos.longitud === null)) {
    throw new Error("Completa ambas coordenadas o déjalas vacías.");
  }

  if (
    datos.latitud !== null &&
    (!Number.isFinite(datos.latitud) ||
      datos.latitud < -90 ||
      datos.latitud > 90)
  ) {
    throw new Error("La latitud no es válida.");
  }

  if (
    datos.longitud !== null &&
    (!Number.isFinite(datos.longitud) ||
      datos.longitud < -180 ||
      datos.longitud > 180)
  ) {
    throw new Error("La longitud no es válida.");
  }

  const inicio = new Date(datos.fechaInicio).getTime();

  const cierre = new Date(datos.cierreInscripciones).getTime();

  if (!Number.isFinite(inicio) || !Number.isFinite(cierre)) {
    throw new Error("Las fechas del torneo no son válidas.");
  }

  if (inicio <= Date.now()) {
    throw new Error("La fecha de inicio debe ser futura.");
  }

  if (cierre <= Date.now()) {
    throw new Error("El cierre de inscripciones debe ser futuro.");
  }

  if (cierre >= inicio) {
    throw new Error(
      "Las inscripciones deben cerrar antes del inicio del torneo.",
    );
  }

  const imagenUrl = datos.imagenUrl?.trim() || null;

  if (imagenUrl && !/^https?:\/\/\S+$/i.test(imagenUrl)) {
    throw new Error("La URL de la imagen no es válida.");
  }

  return {
    ...datos,
    nombre,
    descripcion,
    distrito,
    direccion,
    premio,
    reglamento,
    imagenUrl,
    fechaInicio: new Date(inicio).toISOString(),
    cierreInscripciones: new Date(cierre).toISOString(),
  };
}

function validarInscripcionesAbiertas(torneo: Torneo) {
  if (torneo.estado !== "inscripciones_abiertas") {
    throw new Error("El torneo no tiene inscripciones abiertas.");
  }

  if (new Date(torneo.cierreInscripciones).getTime() <= Date.now()) {
    throw new Error("El plazo de inscripción ha terminado.");
  }
}

function validarGestionInscripciones(torneo: Torneo) {
  if (
    torneo.estado !== "inscripciones_abiertas" &&
    torneo.estado !== "inscripciones_cerradas"
  ) {
    throw new Error("Ya no se pueden gestionar las inscripciones.");
  }

  if (new Date(torneo.fechaInicio).getTime() <= Date.now()) {
    throw new Error("La fecha de inicio del torneo ya llegó.");
  }
}

function obtenerInscripcionesAprobadas(
  db: LocalDatabase,
  tournamentId: ID,
): InscripcionDetalle[] {
  return db.inscripciones.filter(
    (item) => item.tournamentId === tournamentId && item.estado === "aprobada",
  );
}

function validarJugadorSinDuplicados(
  db: LocalDatabase,
  tournamentId: ID,
  userId: ID | null,
  registrationId?: ID,
) {
  if (!userId) return;

  const duplicado = db.inscripciones.some(
    (inscripcion) =>
      inscripcion.tournamentId === tournamentId &&
      inscripcion.id !== registrationId &&
      inscripcion.estado !== "rechazada" &&
      inscripcion.jugadores.some((jugador) => jugador.userId === userId),
  );

  if (duplicado) {
    throw new Error(
      "Uno de los jugadores registrados ya representa a otro equipo en este torneo.",
    );
  }
}

function notificarInscripcion(
  db: LocalDatabase,
  inscripcion: InscripcionDetalle,
  torneo: Torneo,
  aprobada: boolean,
) {
  db.notificaciones.push({
    id: generarId(),
    userId: inscripcion.capitanId,
    tipo: aprobada ? "inscripcion_aprobada" : "inscripcion_rechazada",
    titulo: aprobada ? "Inscripción aprobada" : "Inscripción rechazada",
    mensaje: aprobada
      ? `${inscripcion.nombreEquipo} fue aceptado en ${torneo.nombre}.`
      : `La inscripción de ${inscripcion.nombreEquipo} en ${torneo.nombre} fue rechazada.`,
    referenciaId: inscripcion.id,
    leida: false,
    creadoEn: fechaActual(),
  });
}

// ==========================================
// REPOSITORIO LOCAL DE TORNEOS
// ==========================================

export function crearMockTorneosRepository(
  obtenerUsuarioActual: () => ID | null,
  puedeOrganizar: () => boolean,
): TorneosRepositoryExtendido {
  function exigirUsuario(): ID {
    const userId = obtenerUsuarioActual();

    if (!userId) {
      throw new Error("Debes iniciar sesión para realizar esta operación.");
    }

    return userId;
  }

  function exigirOrganizador(): ID {
    const userId = exigirUsuario();

    if (!puedeOrganizar()) {
      throw new Error("No tienes permisos para organizar torneos.");
    }

    return userId;
  }

  function exigirPropietario(torneo: Torneo): ID {
    const userId = exigirOrganizador();

    if (torneo.organizadorId !== userId) {
      throw new Error(
        "Solo el organizador propietario puede gestionar este torneo.",
      );
    }

    return userId;
  }

  return {
    // ======================================
    // 1. LISTAR TORNEOS DISPONIBLES
    // ======================================

    async listarTorneosDisponibles() {
      const db = await obtenerBaseLocal();

      return db.torneos
        .filter(
          (torneo) =>
            torneo.estado === "inscripciones_abiertas" &&
            new Date(torneo.cierreInscripciones).getTime() > Date.now(),
        )
        .sort(
          (a, b) =>
            new Date(a.fechaInicio).getTime() -
            new Date(b.fechaInicio).getTime(),
        );
    },

    // ======================================
    // 2. LISTAR MIS TORNEOS
    // ======================================

    async listarMisTorneos(organizadorId) {
      const userId = exigirOrganizador();

      if (organizadorId !== userId) {
        throw new Error("No puedes consultar la gestión de otro organizador.");
      }

      const db = await obtenerBaseLocal();

      return db.torneos
        .filter((torneo) => torneo.organizadorId === organizadorId)
        .sort(
          (a, b) =>
            new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime(),
        );
    },

    // ======================================
    // 3. OBTENER DETALLE DEL TORNEO
    // ======================================

    async obtenerTorneo(tournamentId) {
      const db = await obtenerBaseLocal();

      const torneo = buscarTorneo(db, tournamentId);

      if (
        torneo.estado === "borrador" &&
        torneo.organizadorId !== obtenerUsuarioActual()
      ) {
        throw new Error("Este torneo todavía no ha sido publicado.");
      }

      return torneo;
    },

    // ======================================
    // 4. CREAR TORNEO
    // ======================================

    async crearTorneo(datos) {
      const userId = exigirOrganizador();

      if (datos.organizadorId !== userId) {
        throw new Error("El organizador debe coincidir con la sesión actual.");
      }

      const datosValidados = validarDatosTorneo(datos);

      return modificarBaseLocal((db) => {
        const torneo: Torneo = {
          ...datosValidados,
          id: generarId(),
          organizadorId: userId,
          estado: "borrador",
          campeonRegistrationId: null,
          creadoEn: fechaActual(),
        };

        db.torneos.push(torneo);

        return torneo;
      });
    },

    // ======================================
    // 5. PUBLICAR TORNEO
    // ======================================

    async publicarTorneo(tournamentId) {
      await modificarBaseLocal((db) => {
        const torneo = buscarTorneo(db, tournamentId);

        exigirPropietario(torneo);

        if (torneo.estado !== "borrador") {
          throw new Error("Solo puedes publicar un torneo en borrador.");
        }

        validarDatosTorneo(torneo);

        torneo.estado = "inscripciones_abiertas";
      });
    },

    // ======================================
    // 6. CERRAR INSCRIPCIONES
    // ======================================

    async cerrarInscripciones(tournamentId) {
      await modificarBaseLocal((db) => {
        const torneo = buscarTorneo(db, tournamentId);

        exigirPropietario(torneo);

        if (torneo.estado !== "inscripciones_abiertas") {
          throw new Error("Las inscripciones no están abiertas.");
        }

        torneo.estado = "inscripciones_cerradas";
      });
    },

    // ======================================
    // 7. INSCRIBIR EQUIPO
    // ======================================

    async inscribirEquipo(tournamentId, teamId, jugadores) {
      const userId = exigirUsuario();

      return modificarBaseLocal((db) => {
        const torneo = buscarTorneo(db, tournamentId);

        const equipo = buscarEquipo(db, teamId);

        validarInscripcionesAbiertas(torneo);

        if (equipo.capitanId !== userId) {
          throw new Error("Solo el capitán puede inscribir al equipo.");
        }

        if (equipo.modalidad !== torneo.modalidad) {
          throw new Error(
            "La modalidad del equipo no coincide con la del torneo.",
          );
        }

        const inscripcionExistente = db.inscripciones.some(
          (item) =>
            item.tournamentId === tournamentId &&
            item.teamId === teamId &&
            item.estado !== "rechazada",
        );

        if (inscripcionExistente) {
          throw new Error("Este equipo ya tiene una inscripción en el torneo.");
        }

        const aprobadas = obtenerInscripcionesAprobadas(db, tournamentId);

        if (aprobadas.length >= torneo.maxEquipos) {
          throw new Error("El torneo ya alcanzó su capacidad máxima.");
        }

        const idsSeleccionados = new Set(
          jugadores.map((item) => item.playerId),
        );

        if (idsSeleccionados.size !== jugadores.length) {
          throw new Error("No puedes seleccionar un jugador más de una vez.");
        }

        const titulares = jugadores.filter((item) => item.esTitular).length;

        const suplentes = jugadores.length - titulares;

        if (titulares !== torneo.modalidad) {
          throw new Error(
            `Debes seleccionar exactamente ${torneo.modalidad} titulares.`,
          );
        }

        if (suplentes > torneo.maxSuplentes) {
          throw new Error(
            `Solo puedes seleccionar hasta ${torneo.maxSuplentes} suplentes.`,
          );
        }

        const integrantesActivos = db.integrantes.filter(
          (item) => item.teamId === teamId && item.activo,
        );

        const registrationId = generarId();

        const plantillaOficial: ParticipanteTorneo[] = jugadores.map(
          (seleccion) => {
            const integrante = integrantesActivos.find(
              (item) => item.playerId === seleccion.playerId,
            );

            if (!integrante) {
              throw new Error(
                "Uno de los jugadores no pertenece a la plantilla activa.",
              );
            }

            const jugador = db.jugadores.find(
              (item) => item.id === seleccion.playerId,
            );

            if (!jugador) {
              throw new Error(
                "No se encontró uno de los jugadores seleccionados.",
              );
            }

            validarJugadorSinDuplicados(db, tournamentId, jugador.userId);

            return {
              id: generarId(),
              registrationId,
              playerId: jugador.id,
              userId: jugador.userId,
              nombre: jugador.nombre,
              dorsal: integrante.dorsal,
              esTitular: seleccion.esTitular,
            };
          },
        );

        const cuentasRegistradas = plantillaOficial
          .map((item) => item.userId)
          .filter((item): item is ID => item !== null);

        if (new Set(cuentasRegistradas).size !== cuentasRegistradas.length) {
          throw new Error(
            "Una cuenta registrada no puede ocupar dos posiciones en la plantilla.",
          );
        }

        const inscripcion: InscripcionDetalle = {
          id: registrationId,
          tournamentId,
          teamId,
          capitanId: userId,
          nombreEquipo: equipo.nombre,
          escudoUrl: equipo.escudoUrl,
          modalidad: equipo.modalidad,
          estado: "pendiente",
          fechaInscripcion: fechaActual(),
          jugadores: plantillaOficial,
        };

        db.inscripciones.push(inscripcion);

        return inscripcion;
      });
    },

    // ======================================
    // 8. LISTAR INSCRIPCIONES
    // ======================================

    async listarInscripciones(tournamentId) {
      const userId = exigirUsuario();

      const db = await obtenerBaseLocal();

      const torneo = buscarTorneo(db, tournamentId);

      const esOrganizador = torneo.organizadorId === userId && puedeOrganizar();

      return db.inscripciones
        .filter(
          (item) =>
            item.tournamentId === tournamentId &&
            (esOrganizador ||
              item.capitanId === userId ||
              db.equipos.some(
                (equipo) =>
                  equipo.id === item.teamId && equipo.capitanId === userId,
              ) ||
              item.jugadores.some((jugador) => jugador.userId === userId)),
        )
        .sort(
          (a, b) =>
            new Date(b.fechaInscripcion).getTime() -
            new Date(a.fechaInscripcion).getTime(),
        );
    },

    // ======================================
    // 9. APROBAR INSCRIPCIÓN
    // ======================================

    async aprobarInscripcion(registrationId) {
      await modificarBaseLocal((db) => {
        const inscripcion = buscarInscripcion(db, registrationId);

        const torneo = buscarTorneo(db, inscripcion.tournamentId);

        exigirPropietario(torneo);

        validarGestionInscripciones(torneo);

        if (inscripcion.estado !== "pendiente") {
          throw new Error("Solo puedes aprobar inscripciones pendientes.");
        }

        const aprobadas = obtenerInscripcionesAprobadas(db, torneo.id);

        if (aprobadas.length >= torneo.maxEquipos) {
          throw new Error("El torneo alcanzó su capacidad máxima.");
        }

        for (const jugador of inscripcion.jugadores) {
          validarJugadorSinDuplicados(
            db,
            torneo.id,
            jugador.userId,
            registrationId,
          );
        }

        inscripcion.estado = "aprobada";

        notificarInscripcion(db, inscripcion, torneo, true);
      });
    },

    // ======================================
    // 10. RECHAZAR INSCRIPCIÓN
    // ======================================

    async rechazarInscripcion(registrationId) {
      await modificarBaseLocal((db) => {
        const inscripcion = buscarInscripcion(db, registrationId);

        const torneo = buscarTorneo(db, inscripcion.tournamentId);

        exigirPropietario(torneo);

        validarGestionInscripciones(torneo);

        if (inscripcion.estado !== "pendiente") {
          throw new Error("Solo puedes rechazar inscripciones pendientes.");
        }

        inscripcion.estado = "rechazada";

        notificarInscripcion(db, inscripcion, torneo, false);
      });
    },

    // ======================================
    // 11. OBTENER EQUIPOS CONFIRMADOS
    // ======================================

    async obtenerEquiposConfirmados(tournamentId) {
      exigirUsuario();

      const db = await obtenerBaseLocal();

      const torneo = buscarTorneo(db, tournamentId);

      if (torneo.estado === "borrador" || torneo.estado === "cancelado") {
        throw new Error("El torneo no está disponible para competición.");
      }

      return obtenerInscripcionesAprobadas(db, tournamentId).sort(
        (a, b) =>
          new Date(a.fechaInscripcion).getTime() -
          new Date(b.fechaInscripcion).getTime(),
      );
    },

    // ======================================
    // 12. EDITAR TORNEO
    // EXTENSIÓN DEL CONTRATO OFICIAL
    // ======================================

    async editarTorneo(tournamentId, datos) {
      return modificarBaseLocal((db) => {
        const torneo = buscarTorneo(db, tournamentId);

        exigirPropietario(torneo);

        if (torneo.estado !== "borrador") {
          throw new Error("Solo puedes editar torneos que estén en borrador.");
        }

        const datosValidados = validarDatosTorneo({
          ...datos,
          organizadorId: torneo.organizadorId,
        });

        const actualizado: Torneo = {
          ...torneo,
          ...datosValidados,
          id: torneo.id,
          organizadorId: torneo.organizadorId,
          creadoEn: torneo.creadoEn,
          estado: torneo.estado,
          campeonRegistrationId: torneo.campeonRegistrationId,
        };

        const indice = db.torneos.findIndex((item) => item.id === tournamentId);

        db.torneos[indice] = actualizado;

        return actualizado;
      });
    },
  };
}
