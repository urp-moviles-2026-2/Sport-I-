import type {
  ID,
  Equipo,
  EquipoDetalle,
  Jugador,
  InvitacionEquipo,
  TransferenciaCapitania,
} from "../../contracts/pelotaya";

import type { EquiposRepository } from "../../contracts/repositories";

import {
  obtenerBaseLocal,
  modificarBaseLocal,
  type LocalDatabase,
} from "../shared/localDatabase";

import { generarId, fechaActual } from "../shared/localStorage";

// ==========================================
// CONSTANTES
// ==========================================

const DORSAL_MINIMO = 1;
const DORSAL_MAXIMO = 99;

const NOMBRE_EQUIPO_MINIMO = 3;
const NOMBRE_EQUIPO_MAXIMO = 50;

const NOMBRE_JUGADOR_MINIMO = 2;
const NOMBRE_JUGADOR_MAXIMO = 60;

const DURACION_INVITACION_MS = 7 * 24 * 60 * 60 * 1000;

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function buscarEquipo(db: LocalDatabase, teamId: ID): Equipo {
  const equipo = db.equipos.find((item) => item.id === teamId);

  if (!equipo) {
    throw new Error("El equipo no existe.");
  }

  return equipo;
}

function validarNombreEquipo(nombre: string): string {
  const nombreLimpio = nombre.trim();

  if (
    nombreLimpio.length < NOMBRE_EQUIPO_MINIMO ||
    nombreLimpio.length > NOMBRE_EQUIPO_MAXIMO
  ) {
    throw new Error("El nombre del equipo debe tener entre 3 y 50 caracteres.");
  }

  return nombreLimpio;
}

function construirDetalle(db: LocalDatabase, equipo: Equipo): EquipoDetalle {
  return {
    ...equipo,

    integrantes: db.integrantes
      .filter((item) => item.teamId === equipo.id && item.activo)
      .map((item) => {
        const jugador = db.jugadores.find((j) => j.id === item.playerId);

        if (!jugador) {
          throw new Error("Jugador no encontrado.");
        }

        return {
          ...item,
          jugador,
        };
      })
      .sort((a, b) => a.dorsal - b.dorsal),
  };
}

function obtenerJugadorRegistrado(db: LocalDatabase, userId: ID): Jugador {
  const usuario = db.usuarios.find((item) => item.id === userId);

  if (!usuario) {
    throw new Error("Usuario no registrado en la base local.");
  }

  const existente = db.jugadores.find((item) => item.userId === userId);

  if (existente) {
    return existente;
  }

  const jugador: Jugador = {
    id: generarId(),
    userId,
    nombre: usuario.nombre,
    avatarUrl: usuario.avatarUrl,
    vinculadoEn: fechaActual(),
  };

  db.jugadores.push(jugador);

  return jugador;
}

function validarDorsal(db: LocalDatabase, teamId: ID, dorsal: number): void {
  if (
    !Number.isInteger(dorsal) ||
    dorsal < DORSAL_MINIMO ||
    dorsal > DORSAL_MAXIMO
  ) {
    throw new Error("El dorsal debe estar entre 1 y 99.");
  }

  const ocupado = db.integrantes.some(
    (item) => item.teamId === teamId && item.dorsal === dorsal && item.activo,
  );

  if (ocupado) {
    throw new Error("El dorsal ya está ocupado.");
  }
}

function obtenerDorsalDisponible(db: LocalDatabase, teamId: ID): number {
  const dorsalesOcupados = new Set(
    db.integrantes
      .filter((item) => item.teamId === teamId && item.activo)
      .map((item) => item.dorsal),
  );

  for (let dorsal = DORSAL_MINIMO; dorsal <= DORSAL_MAXIMO; dorsal++) {
    if (!dorsalesOcupados.has(dorsal)) {
      return dorsal;
    }
  }

  throw new Error("No hay dorsales disponibles.");
}

function incorporarJugador(
  db: LocalDatabase,
  teamId: ID,
  playerId: ID,
  dorsal: number,
): void {
  buscarEquipo(db, teamId);

  const existente = db.integrantes.find(
    (item) => item.teamId === teamId && item.playerId === playerId,
  );

  if (existente?.activo) {
    throw new Error("El jugador ya pertenece al equipo.");
  }

  validarDorsal(db, teamId, dorsal);

  // Reactivar una membresía anterior.
  if (existente) {
    existente.activo = true;
    existente.dorsal = dorsal;

    return;
  }

  db.integrantes.push({
    id: generarId(),
    teamId,
    playerId,
    dorsal,
    posicion: null,
    activo: true,
  });
}

function incorporarInvitado(
  db: LocalDatabase,
  teamId: ID,
  nombre: string,
  dorsal: number,
): void {
  const nombreLimpio = nombre.trim();

  if (
    nombreLimpio.length < NOMBRE_JUGADOR_MINIMO ||
    nombreLimpio.length > NOMBRE_JUGADOR_MAXIMO
  ) {
    throw new Error(
      "El nombre del jugador debe tener entre 2 y 60 caracteres.",
    );
  }

  buscarEquipo(db, teamId);

  validarDorsal(db, teamId, dorsal);

  const jugador: Jugador = {
    id: generarId(),
    userId: null,
    nombre: nombreLimpio,
    avatarUrl: null,
    vinculadoEn: null,
  };

  db.jugadores.push(jugador);

  incorporarJugador(db, teamId, jugador.id, dorsal);
}

function invitacionExpirada(invitacion: InvitacionEquipo): boolean {
  return new Date(invitacion.expiraEn).getTime() <= Date.now();
}

function buscarInvitacion(db: LocalDatabase, codigo: string): InvitacionEquipo {
  const codigoLimpio = codigo.trim().toUpperCase();

  if (!/^[A-F0-9]{8}$/.test(codigoLimpio)) {
    throw new Error("El código debe tener 8 caracteres válidos.");
  }

  const invitacion = db.invitaciones.find(
    (item) => item.codigo === codigoLimpio,
  );

  if (!invitacion) {
    throw new Error("Código de invitación inválido.");
  }

  if (
    invitacion.estado === "expirada" ||
    (invitacion.estado === "pendiente" && invitacionExpirada(invitacion))
  ) {
    throw new Error("La invitación ha expirado.");
  }

  if (invitacion.estado !== "pendiente") {
    throw new Error("La invitación ya no está disponible.");
  }

  if (invitacion.usos >= invitacion.maxUsos) {
    throw new Error("La invitación alcanzó su límite de usos.");
  }

  buscarEquipo(db, invitacion.teamId);

  return invitacion;
}

function consumirInvitacion(invitacion: InvitacionEquipo): void {
  invitacion.usos += 1;

  if (invitacion.usos >= invitacion.maxUsos) {
    invitacion.estado = "aceptada";
  }
}

function marcarNotificacionTransferenciaLeida(
  db: LocalDatabase,
  transferenciaId: ID,
  userId: ID,
): void {
  db.notificaciones.forEach((notificacion) => {
    if (
      notificacion.userId === userId &&
      notificacion.referenciaId === transferenciaId &&
      notificacion.tipo === "transferencia_capitania"
    ) {
      notificacion.leida = true;
    }
  });
}

// ==========================================
// CONTRATO EXTENDIDO DEL MÓDULO
// ==========================================

export interface EquiposRepositoryExtendido extends EquiposRepository {
  editarEquipo(
    teamId: ID,
    datos: Pick<Equipo, "nombre" | "escudoUrl">,
  ): Promise<Equipo>;

  listarInvitaciones(teamId: ID): Promise<InvitacionEquipo[]>;

  solicitarTransferenciaCapitania(
    teamId: ID,
    nuevoCapitanId: ID,
  ): Promise<TransferenciaCapitania>;

  listarTransferenciasCapitania(): Promise<TransferenciaCapitania[]>;

  responderTransferenciaCapitania(
    transferenciaId: ID,
    aceptar: boolean,
  ): Promise<void>;
}

// ==========================================
// REPOSITORIO LOCAL DE EQUIPOS
// ==========================================

export function crearMockEquiposRepository(
  obtenerUsuarioId: () => ID | null,
): EquiposRepositoryExtendido {
  // ========================================
  // VALIDACIONES DE PERMISOS
  // ========================================

  function exigirUsuario(): ID {
    const userId = obtenerUsuarioId();

    if (!userId) {
      throw new Error("Debes iniciar sesión.");
    }

    return userId;
  }

  function exigirCapitan(db: LocalDatabase, teamId: ID): Equipo {
    const userId = exigirUsuario();

    const equipo = buscarEquipo(db, teamId);

    if (equipo.capitanId !== userId) {
      throw new Error("Solo el capitán puede realizar esta operación.");
    }

    return equipo;
  }

  return {
    // ======================================
    // 1. LISTAR MIS EQUIPOS
    // ======================================

    async listarMisEquipos(userId) {
      if (userId !== exigirUsuario()) {
        throw new Error("No puedes consultar estos equipos.");
      }

      const db = await obtenerBaseLocal();

      const jugadoresIds = new Set(
        db.jugadores
          .filter((item) => item.userId === userId)
          .map((item) => item.id),
      );

      return db.equipos
        .filter(
          (equipo) =>
            equipo.capitanId === userId ||
            db.integrantes.some(
              (item) =>
                item.teamId === equipo.id &&
                item.activo &&
                jugadoresIds.has(item.playerId),
            ),
        )
        .map((equipo) => construirDetalle(db, equipo));
    },

    // ======================================
    // 2. OBTENER DETALLE DE UN EQUIPO
    // ======================================

    async obtenerEquipo(teamId) {
      const db = await obtenerBaseLocal();

      const equipo = buscarEquipo(db, teamId);

      return construirDetalle(db, equipo);
    },

    // ======================================
    // 3. CREAR EQUIPO PERMANENTE
    // ======================================

    async crearEquipo(datos) {
      return modificarBaseLocal((db) => {
        const userId = exigirUsuario();

        const nombre = validarNombreEquipo(datos.nombre);

        if (datos.modalidad !== 5 && datos.modalidad !== 7) {
          throw new Error("La modalidad debe ser fútbol 5 o fútbol 7.");
        }

        if (datos.capitanId !== userId) {
          throw new Error("Capitán inválido.");
        }

        const jugador = obtenerJugadorRegistrado(db, userId);

        const equipo: Equipo = {
          id: generarId(),
          nombre,
          modalidad: datos.modalidad,
          escudoUrl: datos.escudoUrl?.trim() || null,
          capitanId: userId,
          creadoEn: fechaActual(),
        };

        db.equipos.push(equipo);

        // El creador se convierte automáticamente
        // en capitán e integrante del equipo.
        incorporarJugador(db, equipo.id, jugador.id, 1);

        return equipo;
      });
    },

    // ======================================
    // 4. AGREGAR JUGADOR INVITADO
    // ======================================

    async agregarInvitado(teamId, nombre, dorsal) {
      await modificarBaseLocal((db) => {
        exigirCapitan(db, teamId);

        incorporarInvitado(db, teamId, nombre, dorsal);
      });
    },

    // ======================================
    // 5. EXPULSAR INTEGRANTE
    // ======================================

    async expulsarIntegrante(teamId, integranteId) {
      await modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        const integrante = db.integrantes.find(
          (item) =>
            item.id === integranteId && item.teamId === teamId && item.activo,
        );

        if (!integrante) {
          throw new Error("Integrante no encontrado.");
        }

        const jugador = db.jugadores.find(
          (item) => item.id === integrante.playerId,
        );

        if (!jugador) {
          throw new Error("Jugador no encontrado.");
        }

        if (jugador.userId === equipo.capitanId) {
          throw new Error("No puedes expulsar al capitán.");
        }

        // Baja lógica: conserva el historial.
        integrante.activo = false;

        // Invalidar transferencias pendientes
        // dirigidas al jugador expulsado.
        if (jugador.userId) {
          const jugadorUserId = jugador.userId;

          db.transferencias.forEach((transferencia) => {
            if (
              transferencia.teamId === teamId &&
              transferencia.nuevoCapitanId === jugadorUserId &&
              transferencia.estado === "pendiente"
            ) {
              transferencia.estado = "rechazada";

              marcarNotificacionTransferenciaLeida(
                db,
                transferencia.id,
                jugadorUserId,
              );
            }
          });
        }
      });
    },

    // ======================================
    // 6. GENERAR INVITACIÓN
    // ======================================

    async generarInvitacion(teamId) {
      return modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        let codigo: string;

        do {
          codigo = generarId().replace(/-/g, "").slice(0, 8).toUpperCase();
        } while (db.invitaciones.some((item) => item.codigo === codigo));

        const invitacion: InvitacionEquipo = {
          id: generarId(),
          teamId,
          creadoPor: equipo.capitanId,
          codigo,
          destinatarioId: null,
          estado: "pendiente",
          creadoEn: fechaActual(),
          expiraEn: new Date(Date.now() + DURACION_INVITACION_MS).toISOString(),
          maxUsos: 1,
          usos: 0,
        };

        db.invitaciones.push(invitacion);

        return invitacion;
      });
    },

    // ======================================
    // 7. VALIDAR CÓDIGO DE INVITACIÓN
    // ======================================

    async validarInvitacion(codigo) {
      const db = await obtenerBaseLocal();

      const invitacion = buscarInvitacion(db, codigo);

      return invitacion;
    },

    // ======================================
    // 8. ACEPTAR INVITACIÓN CON CUENTA
    // ======================================

    async aceptarInvitacion(codigo, userId) {
      await modificarBaseLocal((db) => {
        if (userId !== exigirUsuario()) {
          throw new Error("Usuario inválido.");
        }

        const invitacion = buscarInvitacion(db, codigo);

        if (
          invitacion.destinatarioId !== null &&
          invitacion.destinatarioId !== userId
        ) {
          throw new Error("La invitación pertenece a otro usuario.");
        }

        const equipo = buscarEquipo(db, invitacion.teamId);

        const jugador = obtenerJugadorRegistrado(db, userId);

        const yaPertenece = db.integrantes.some(
          (item) =>
            item.teamId === equipo.id &&
            item.playerId === jugador.id &&
            item.activo,
        );

        if (yaPertenece) {
          throw new Error("Ya perteneces a este equipo.");
        }

        const dorsal = obtenerDorsalDisponible(db, equipo.id);

        incorporarJugador(db, equipo.id, jugador.id, dorsal);

        consumirInvitacion(invitacion);

        // Notificar al capitán sobre el nuevo jugador.
        db.notificaciones.push({
          id: generarId(),
          userId: equipo.capitanId,
          tipo: "invitacion_equipo",
          titulo: "Nuevo integrante",
          mensaje: `${jugador.nombre} se ha unido a ${equipo.nombre}.`,
          referenciaId: equipo.id,
          leida: false,
          creadoEn: fechaActual(),
        });
      });
    },

    // ======================================
    // 9. ACEPTAR INVITACIÓN COMO INVITADO
    // ======================================

    async aceptarComoInvitado(codigo, nombre, dorsal) {
      await modificarBaseLocal((db) => {
        const invitacion = buscarInvitacion(db, codigo);

        if (invitacion.destinatarioId !== null) {
          throw new Error("Esta invitación requiere una cuenta específica.");
        }

        const equipo = buscarEquipo(db, invitacion.teamId);

        incorporarInvitado(db, equipo.id, nombre, dorsal);

        consumirInvitacion(invitacion);

        db.notificaciones.push({
          id: generarId(),
          userId: equipo.capitanId,
          tipo: "invitacion_equipo",
          titulo: "Nuevo jugador invitado",
          mensaje: `${nombre.trim()} se ha unido a ${equipo.nombre} como invitado.`,
          referenciaId: equipo.id,
          leida: false,
          creadoEn: fechaActual(),
        });
      });
    },

    // ======================================
    // 10. REVOCAR INVITACIÓN
    // ======================================

    async revocarInvitacion(invitacionId) {
      await modificarBaseLocal((db) => {
        const invitacion = db.invitaciones.find(
          (item) => item.id === invitacionId,
        );

        if (!invitacion) {
          throw new Error("Invitación no encontrada.");
        }

        exigirCapitan(db, invitacion.teamId);

        if (invitacion.estado !== "pendiente") {
          throw new Error("La invitación ya no está pendiente.");
        }

        if (invitacionExpirada(invitacion)) {
          throw new Error("La invitación ya ha expirado.");
        }

        invitacion.estado = "revocada";
      });
    },

    // ======================================
    // 11. EDITAR INFORMACIÓN DEL EQUIPO
    // ======================================

    async editarEquipo(teamId, datos) {
      return modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        equipo.nombre = validarNombreEquipo(datos.nombre);

        equipo.escudoUrl = datos.escudoUrl?.trim() || null;

        // La modalidad permanece fija.
        // No se modifican los datos históricos
        // de inscripciones anteriores.

        return equipo;
      });
    },

    // ======================================
    // 12. LISTAR INVITACIONES GUARDADAS
    // ======================================

    async listarInvitaciones(teamId) {
      return modificarBaseLocal((db) => {
        exigirCapitan(db, teamId);

        const invitaciones = db.invitaciones.filter(
          (item) => item.teamId === teamId,
        );

        // Actualizar y persistir invitaciones vencidas.
        invitaciones.forEach((item) => {
          if (item.estado === "pendiente" && invitacionExpirada(item)) {
            item.estado = "expirada";
          }
        });

        return [...invitaciones].sort(
          (a, b) =>
            new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime(),
        );
      });
    },

    // ======================================
    // 13. SOLICITAR TRANSFERENCIA
    //     DE CAPITANÍA
    // ======================================

    async solicitarTransferenciaCapitania(teamId, nuevoCapitanId) {
      return modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        if (nuevoCapitanId === equipo.capitanId) {
          throw new Error("Ya eres el capitán de este equipo.");
        }

        const jugador = db.jugadores.find(
          (item) => item.userId === nuevoCapitanId,
        );

        if (!jugador) {
          throw new Error("El nuevo capitán debe tener una cuenta registrada.");
        }

        const perteneceAlEquipo = db.integrantes.some(
          (item) =>
            item.teamId === teamId &&
            item.playerId === jugador.id &&
            item.activo,
        );

        if (!perteneceAlEquipo) {
          throw new Error("El jugador no pertenece al equipo.");
        }

        const pendiente = db.transferencias.some(
          (item) => item.teamId === teamId && item.estado === "pendiente",
        );

        if (pendiente) {
          throw new Error(
            "Ya existe una solicitud de transferencia pendiente.",
          );
        }

        const transferencia: TransferenciaCapitania = {
          id: generarId(),
          teamId,
          capitanActualId: equipo.capitanId,
          nuevoCapitanId,
          estado: "pendiente",
          creadoEn: fechaActual(),
        };

        db.transferencias.push(transferencia);

        // Notificar al posible nuevo capitán.
        db.notificaciones.push({
          id: generarId(),
          userId: nuevoCapitanId,
          tipo: "transferencia_capitania",
          titulo: "Solicitud de capitanía",
          mensaje: `Te han propuesto ser capitán de ${equipo.nombre}.`,
          referenciaId: transferencia.id,
          leida: false,
          creadoEn: fechaActual(),
        });

        return transferencia;
      });
    },

    // ======================================
    // 14. CONSULTAR TRANSFERENCIAS
    //     DE CAPITANÍA
    // ======================================

    async listarTransferenciasCapitania() {
      const userId = exigirUsuario();

      const db = await obtenerBaseLocal();

      return db.transferencias
        .filter(
          (item) =>
            item.capitanActualId === userId || item.nuevoCapitanId === userId,
        )
        .sort(
          (a, b) =>
            new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime(),
        );
    },

    // ======================================
    // 15. ACEPTAR O RECHAZAR CAPITANÍA
    // ======================================

    async responderTransferenciaCapitania(transferenciaId, aceptar) {
      await modificarBaseLocal((db) => {
        const userId = exigirUsuario();

        const transferencia = db.transferencias.find(
          (item) => item.id === transferenciaId,
        );

        if (!transferencia) {
          throw new Error("La solicitud no existe.");
        }

        if (transferencia.nuevoCapitanId !== userId) {
          throw new Error("No puedes responder esta solicitud.");
        }

        if (transferencia.estado !== "pendiente") {
          throw new Error("Esta solicitud ya fue respondida.");
        }

        const equipo = buscarEquipo(db, transferencia.teamId);

        if (aceptar) {
          if (equipo.capitanId !== transferencia.capitanActualId) {
            throw new Error("El capitán del equipo ha cambiado.");
          }

          const jugador = db.jugadores.find((item) => item.userId === userId);

          const perteneceAlEquipo =
            jugador &&
            db.integrantes.some(
              (item) =>
                item.teamId === equipo.id &&
                item.playerId === jugador.id &&
                item.activo,
            );

          if (!perteneceAlEquipo) {
            throw new Error("Ya no perteneces a este equipo.");
          }

          // Transferir la capitanía únicamente
          // después de recibir la aceptación.
          equipo.capitanId = userId;

          transferencia.estado = "aceptada";
        } else {
          transferencia.estado = "rechazada";
        }

        // Marcar la solicitud original como leída.
        marcarNotificacionTransferenciaLeida(db, transferencia.id, userId);

        // Notificar al capitán que inició
        // la solicitud de transferencia.
        db.notificaciones.push({
          id: generarId(),
          userId: transferencia.capitanActualId,
          tipo: "transferencia_capitania",

          titulo: aceptar ? "Capitanía transferida" : "Transferencia rechazada",

          mensaje: aceptar
            ? `La capitanía de ${equipo.nombre} fue transferida correctamente.`
            : `La solicitud de capitanía de ${equipo.nombre} fue rechazada.`,

          referenciaId: transferencia.id,
          leida: false,
          creadoEn: fechaActual(),
        });
      });
    },
  };
}
