import AsyncStorage from '@react-native-async-storage/async-storage';
import {LocalRepository, type SharedRun} from './repository';
import {obtenerBaseLocal, modificarBaseLocal, type LocalDatabase} from '../shared/localDatabase';
import type {State} from './engine';

// Los dos módulos comparten una sola transacción local. No se generan torneos ficticios.
function estado(db: LocalDatabase): State {
  return {torneos: db.torneos, equipos: db.inscripciones, ...(db.competicion ?? {
    partidos: [], eventos: [], participaciones: [], elo: [], insignias: [],
  })};
}
const sharedRun: SharedRun = async (fn, write) => {
  if (!write) return fn(estado(await obtenerBaseLocal()));
  return modificarBaseLocal(db => {
    const s = estado(db);
    const result = fn(s);
    db.torneos = s.torneos;
    db.inscripciones = s.equipos;
    db.competicion = {partidos:s.partidos,eventos:s.eventos,participaciones:s.participaciones,elo:s.elo,insignias:s.insignias};
    return result;
  });
};
export const createRepository=(userId:string,organizer:boolean)=>new LocalRepository(AsyncStorage,userId,organizer,sharedRun);
