import type {Torneo,InscripcionDetalle} from '@/contracts/pelotaya';
import type {TorneosRepositoryExtendido} from './mockRepository';
import {rpc,rpcRow,rows,required} from '../shared/remote';
export const listarTorneosRemotos=()=>rows<Torneo>('official_tournaments');
export const listarInscripcionesRemotas=(id:string)=>rpc<InscripcionDetalle[]>('py_inscripciones_torneo',{p_torneo:id});
export function crearTorneosRemoto(actor:string|null,organizador:boolean):TorneosRepositoryExtendido{
 const requireRole=()=>{if(!actor||!organizador)throw new Error('Activa el modo organizador')};
 const get=async(id:string)=>required((await rows<Torneo>('official_tournaments',{id}))[0]);
 return {
  async listarTorneosDisponibles(){return (await listarTorneosRemotos()).filter(t=>!['borrador','cancelado'].includes(t.estado))},
  async listarMisTorneos(id){if(!actor||actor!==id)throw new Error('Sin permiso');return rows<Torneo>('official_tournaments',{organizador_id:id})},
  obtenerTorneo:get,
  async crearTorneo(d){requireRole();return get(await rpc<string>('py_crear_torneo',{p_datos:d}))},
  async editarTorneo(id,d){requireRole();return rpcRow<Torneo>('py_editar_torneo',{p_torneo:id,p_datos:d})},
  async publicarTorneo(id){requireRole();await rpc('py_estado_inscripciones',{p_torneo:id,p_estado:'inscripciones_abiertas'})},
  async cerrarInscripciones(id){requireRole();await rpc('py_estado_inscripciones',{p_torneo:id,p_estado:'inscripciones_cerradas'})},
  async inscribirEquipo(id,team,jugadores){const r=await rpc<string>('py_inscribir_equipo',{p_torneo:id,p_equipo:team,p_jugadores:jugadores});return required((await listarInscripcionesRemotas(id)).find(x=>x.id===r))},
  listarInscripciones:listarInscripcionesRemotas,
  async aprobarInscripcion(id){requireRole();await rpc('py_resolver_inscripcion',{p_inscripcion:id,p_aprobar:true})},
  async rechazarInscripcion(id){requireRole();await rpc('py_resolver_inscripcion',{p_inscripcion:id,p_aprobar:false})},
  async obtenerEquiposConfirmados(id){return (await listarInscripcionesRemotas(id)).filter(x=>x.estado==='aprobada')},
 };
}

export async function resumenOrganizador(userId:string){
 const torneos=await rows<Torneo>('official_tournaments',{organizador_id:userId});
 const datos=await Promise.all(torneos.map(async t=>({inscripciones:await listarInscripcionesRemotas(t.id),partidos:await rows<{id:string}>('official_matches',{tournament_id:t.id})})));
 const inscripciones=datos.flatMap(x=>x.inscripciones);
 const aprobadas=inscripciones.filter(x=>x.estado==='aprobada');
 return {torneos:torneos.length,inscripciones:inscripciones.length,equipos:aprobadas.length,partidos:datos.reduce((n,x)=>n+x.partidos.length,0),jugadores:aprobadas.reduce((n,x)=>n+x.jugadores.length,0)};
}
