import { supabase } from '@/lib/supabase';
export type Jugador = {id:string; nombre:string};
export type Equipo = {id:string; nombre:string; capitan:string; jugadores:Jugador[]};
export type Evento = {jugador:string; tipo:'gol'|'amarilla'|'roja'};
export type Partido = {id:string; ronda:number; pos:number; a:string|null; b:string|null; marcador:[number,number]|null; eventos:Evento[]; ganador?:string};
export type Torneo = {id:string; propietario:string; nombre:string; zona:string; fecha:string; publicado:boolean; equipos:Equipo[]; partidos:Partido[]};
export async function listarTorneos():Promise<Torneo[]> {
 const {data,error}=await supabase.from('torneos').select('*').order('fecha'); if(error) throw error; return data as Torneo[];
}
export async function operar(accion:string, torneo:string|null, datos:object={}) {
 const {data,error}=await supabase.rpc('operar_torneo',{accion,torneo,datos}); if(error) throw error; return data as string;
}
export function mensajeTorneo(e:unknown) { return (e as {message?:string})?.message || 'No se pudo completar la operación'; }
