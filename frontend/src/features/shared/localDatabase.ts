import type {
  Equipo,
  Jugador,
  IntegranteEquipo,
  InvitacionEquipo,
  TransferenciaCapitania,
  Torneo,
  InscripcionDetalle,
  PerfilUsuario,
  Notificacion,
} from '../../contracts/pelotaya';

import {
  leerDatos,
  guardarDatos,
} from './localStorage';

import type { State } from "../competicion/engine";

export interface LocalDatabase {
  competicion?: Pick<State, "partidos" | "eventos" | "participaciones" | "elo" | "insignias">;
  usuarios: PerfilUsuario[];
  equipos: Equipo[];
  jugadores: Jugador[];
  integrantes: IntegranteEquipo[];
  invitaciones: InvitacionEquipo[];
  transferencias: TransferenciaCapitania[];
  torneos: Torneo[];
  inscripciones: InscripcionDetalle[];
  notificaciones: Notificacion[];
}

const DATABASE_KEY = 'database';

function crearBaseInicial(): LocalDatabase {
  return {
    usuarios: [],
    equipos: [],
    jugadores: [],
    integrantes: [],
    invitaciones: [],
    transferencias: [],
    torneos: [],
    inscripciones: [],
    notificaciones: [],
  };
}

// Evita conflictos entre escrituras simultáneas.
let cola: Promise<void> = Promise.resolve();

export async function obtenerBaseLocal():
  Promise<LocalDatabase> {
  await cola;

  return leerDatos<LocalDatabase>(
    DATABASE_KEY,
    crearBaseInicial()
  );
}

export function modificarBaseLocal<T>(
  operacion: (db: LocalDatabase) => T
): Promise<T> {
  const tarea = cola.then(async () => {
    const db = await leerDatos<LocalDatabase>(
      DATABASE_KEY,
      crearBaseInicial()
    );

    const resultado = operacion(db);

    await guardarDatos(DATABASE_KEY, db);

    return resultado;
  });

  cola = tarea.then(
    () => undefined,
    () => undefined
  );

  return tarea;
}

export async function registrarUsuarioLocal(
  usuario: PerfilUsuario
): Promise<void> {
  await modificarBaseLocal((db) => {
    const indice = db.usuarios.findIndex(
      (item) => item.id === usuario.id
    );

    if (indice >= 0) {
      db.usuarios[indice] = usuario;
    } else {
      db.usuarios.push(usuario);
    }
  });
}