import type {
  ID,
  Equipo,
  EquipoDetalle,
  Jugador,
  InvitacionEquipo,
} from '../../contracts/pelotaya';

import type {
  EquiposRepository,
} from '../../contracts/repositories';

import {
  obtenerBaseLocal,
  modificarBaseLocal,
  type LocalDatabase,
} from '../shared/localDatabase';

import {
  generarId,
  fechaActual,
} from '../shared/localStorage';

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function buscarEquipo(
  db: LocalDatabase,
  teamId: ID
): Equipo {
  const equipo = db.equipos.find(
    (item) => item.id === teamId
  );

  if (!equipo) {
    throw new Error('El equipo no existe.');
  }

  return equipo;
}

function construirDetalle(
  db: LocalDatabase,
  equipo: Equipo
): EquipoDetalle {
  return {
    ...equipo,
    integrantes: db.integrantes
      .filter(
        (item) =>
          item.teamId === equipo.id && item.activo
      )
      .map((item) => {
        const jugador = db.jugadores.find(
          (j) => j.id === item.playerId
        );

        if (!jugador) {
          throw new Error('Jugador no encontrado.');
        }

        return {
          ...item,
          jugador,
        };
      }),
  };
}

function obtenerJugadorRegistrado(
  db: LocalDatabase,
  userId: ID
): Jugador {
  const usuario = db.usuarios.find(
    (item) => item.id === userId
  );

  if (!usuario) {
    throw new Error('Usuario no registrado en la base local.');
  }

  const existente = db.jugadores.find(
    (item) => item.userId === userId
  );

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

function validarDorsal(
  db: LocalDatabase,
  teamId: ID,
  dorsal: number
): void {
  if (
    !Number.isInteger(dorsal) ||
    dorsal < 1 ||
    dorsal > 99
  ) {
    throw new Error('El dorsal debe estar entre 1 y 99.');
  }

  const ocupado = db.integrantes.some(
    (item) =>
      item.teamId === teamId &&
      item.dorsal === dorsal &&
      item.activo
  );

  if (ocupado) {
    throw new Error('El dorsal ya está ocupado.');
  }
}

function obtenerDorsalDisponible(
  db: LocalDatabase,
  teamId: ID
): number {
  for (let dorsal = 1; dorsal <= 99; dorsal++) {
    const ocupado = db.integrantes.some(
      (item) =>
        item.teamId === teamId &&
        item.dorsal === dorsal &&
        item.activo
    );

    if (!ocupado) {
      return dorsal;
    }
  }

  throw new Error('No hay dorsales disponibles.');
}

function incorporarJugador(
  db: LocalDatabase,
  teamId: ID,
  playerId: ID,
  dorsal: number
): void {
  const existente = db.integrantes.find(
    (item) =>
      item.teamId === teamId &&
      item.playerId === playerId
  );

  if (existente?.activo) {
    throw new Error('El jugador ya pertenece al equipo.');
  }

  validarDorsal(db, teamId, dorsal);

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
  dorsal: number
): void {
  const nombreLimpio = nombre.trim();

  if (nombreLimpio.length < 2) {
    throw new Error('Ingresa un nombre válido.');
  }

  validarDorsal(db, teamId, dorsal);

  const jugador: Jugador = {
    id: generarId(),
    userId: null,
    nombre: nombreLimpio,
    avatarUrl: null,
    vinculadoEn: null,
  };

  db.jugadores.push(jugador);

  incorporarJugador(
    db,
    teamId,
    jugador.id,
    dorsal
  );
}

function buscarInvitacion(
  db: LocalDatabase,
  codigo: string
): InvitacionEquipo {
  const invitacion = db.invitaciones.find(
    (item) =>
      item.codigo === codigo.trim().toUpperCase()
  );

  if (!invitacion) {
    throw new Error('Código de invitación inválido.');
  }

  if (invitacion.estado !== 'pendiente') {
    throw new Error('La invitación ya no está disponible.');
  }

  if (
    new Date(invitacion.expiraEn).getTime() <= Date.now()
  ) {
    throw new Error('La invitación ha expirado.');
  }

  if (invitacion.usos >= invitacion.maxUsos) {
    throw new Error('La invitación alcanzó su límite de usos.');
  }

  return invitacion;
}

function consumirInvitacion(
  invitacion: InvitacionEquipo
): void {
  invitacion.usos += 1;

  if (invitacion.usos >= invitacion.maxUsos) {
    invitacion.estado = 'aceptada';
  }
}

// ==========================================
// REPOSITORIO LOCAL DE EQUIPOS
// ==========================================

export function crearMockEquiposRepository(
  obtenerUsuarioId: () => ID | null
): EquiposRepository {

  function exigirUsuario(): ID {
    const userId = obtenerUsuarioId();

    if (!userId) {
      throw new Error('Debes iniciar sesión.');
    }

    return userId;
  }

  function exigirCapitan(
    db: LocalDatabase,
    teamId: ID
  ): Equipo {
    const equipo = buscarEquipo(db, teamId);

    if (equipo.capitanId !== exigirUsuario()) {
      throw new Error(
        'Solo el capitán puede realizar esta operación.'
      );
    }

    return equipo;
  }

  return {

    // 1. Listar mis equipos
    async listarMisEquipos(userId) {
      if (userId !== exigirUsuario()) {
        throw new Error('No puedes consultar estos equipos.');
      }

      const db = await obtenerBaseLocal();

      const jugadoresIds = db.jugadores
        .filter((item) => item.userId === userId)
        .map((item) => item.id);

      return db.equipos
        .filter(
          (equipo) =>
            equipo.capitanId === userId ||
            db.integrantes.some(
              (item) =>
                item.teamId === equipo.id &&
                item.activo &&
                jugadoresIds.includes(item.playerId)
            )
        )
        .map(
          (equipo) => construirDetalle(db, equipo)
        );
    },

    // 2. Obtener detalle de un equipo
    async obtenerEquipo(teamId) {
      const db = await obtenerBaseLocal();

      return construirDetalle(
        db,
        buscarEquipo(db, teamId)
      );
    },

    // 3. Crear equipo permanente
    async crearEquipo(datos) {
      const userId = exigirUsuario();

      return modificarBaseLocal((db) => {
        const nombre = datos.nombre.trim();

        if (nombre.length < 3) {
          throw new Error(
            'El nombre debe tener al menos 3 caracteres.'
          );
        }

        if (
          datos.modalidad !== 5 &&
          datos.modalidad !== 7
        ) {
          throw new Error('Modalidad inválida.');
        }

        if (datos.capitanId !== userId) {
          throw new Error('Capitán inválido.');
        }

        const jugador = obtenerJugadorRegistrado(
          db,
          userId
        );

        const equipo: Equipo = {
          ...datos,
          id: generarId(),
          nombre,
          capitanId: userId,
          creadoEn: fechaActual(),
        };

        db.equipos.push(equipo);

        incorporarJugador(
          db,
          equipo.id,
          jugador.id,
          1
        );

        return equipo;
      });
    },

    // 4. Agregar jugador invitado
    async agregarInvitado(teamId, nombre, dorsal) {
      await modificarBaseLocal((db) => {
        exigirCapitan(db, teamId);

        incorporarInvitado(
          db,
          teamId,
          nombre,
          dorsal
        );
      });
    },

    // 5. Expulsar integrante
    async expulsarIntegrante(teamId, integranteId) {
      await modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        const integrante = db.integrantes.find(
          (item) =>
            item.id === integranteId &&
            item.teamId === teamId &&
            item.activo
        );

        if (!integrante) {
          throw new Error('Integrante no encontrado.');
        }

        const jugador = db.jugadores.find(
          (item) => item.id === integrante.playerId
        );

        if (jugador?.userId === equipo.capitanId) {
          throw new Error('No puedes expulsar al capitán.');
        }

        // Baja lógica: conserva el historial.
        integrante.activo = false;
      });
    },

    // 6. Generar invitación
    async generarInvitacion(teamId) {
      return modificarBaseLocal((db) => {
        const equipo = exigirCapitan(db, teamId);

        let codigo: string;

        do {
          codigo = generarId()
            .replace(/-/g, '')
            .slice(0, 8)
            .toUpperCase();
        } while (
          db.invitaciones.some(
            (item) => item.codigo === codigo
          )
        );

        const invitacion: InvitacionEquipo = {
          id: generarId(),
          teamId,
          creadoPor: equipo.capitanId,
          codigo,
          destinatarioId: null,
          estado: 'pendiente',
          creadoEn: fechaActual(),
          expiraEn: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
          ).toISOString(),
          maxUsos: 1,
          usos: 0,
        };

        db.invitaciones.push(invitacion);

        return invitacion;
      });
    },

    // 7. Validar código de invitación
    async validarInvitacion(codigo) {
      const db = await obtenerBaseLocal();

      return buscarInvitacion(db, codigo);
    },

    // 8. Aceptar invitación con cuenta
    async aceptarInvitacion(codigo, userId) {
      if (userId !== exigirUsuario()) {
        throw new Error('Usuario inválido.');
      }

      await modificarBaseLocal((db) => {
        const invitacion = buscarInvitacion(db, codigo);

        if (
          invitacion.destinatarioId !== null &&
          invitacion.destinatarioId !== userId
        ) {
          throw new Error(
            'La invitación pertenece a otro usuario.'
          );
        }

        buscarEquipo(db, invitacion.teamId);

        const jugador = obtenerJugadorRegistrado(
          db,
          userId
        );

        const dorsal = obtenerDorsalDisponible(
          db,
          invitacion.teamId
        );

        incorporarJugador(
          db,
          invitacion.teamId,
          jugador.id,
          dorsal
        );

        consumirInvitacion(invitacion);
      });
    },

    // 9. Aceptar invitación como invitado
    async aceptarComoInvitado(codigo, nombre, dorsal) {
      await modificarBaseLocal((db) => {
        const invitacion = buscarInvitacion(db, codigo);

        if (invitacion.destinatarioId !== null) {
          throw new Error(
            'Esta invitación requiere una cuenta específica.'
          );
        }

        buscarEquipo(db, invitacion.teamId);

        incorporarInvitado(
          db,
          invitacion.teamId,
          nombre,
          dorsal
        );

        consumirInvitacion(invitacion);
      });
    },

    // 10. Revocar invitación
    async revocarInvitacion(invitacionId) {
      await modificarBaseLocal((db) => {
        const invitacion = db.invitaciones.find(
          (item) => item.id === invitacionId
        );

        if (!invitacion) {
          throw new Error('Invitación no encontrada.');
        }

        exigirCapitan(db, invitacion.teamId);

        if (invitacion.estado !== 'pendiente') {
          throw new Error(
            'La invitación ya no está pendiente.'
          );
        }

        invitacion.estado = 'revocada';
      });
    },
  };
}