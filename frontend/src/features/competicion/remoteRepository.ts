import type {CompeticionRepository,EstadisticasRepository} from '@/contracts/repositories';
import type {Partido,EventoPartido,ParticipacionPartido,EstadisticasPerfil,InsigniaUsuario,MovimientoElo} from '@/contracts/pelotaya';
import {rpc,rows,required} from '../shared/remote';
import {listarTorneosRemotos,listarInscripcionesRemotas} from '../torneos/remoteRepository';
import {stats} from './engine';
export function createRepository(actor:string,organizer:boolean){
 const role=()=>{if(!organizer)throw new Error('Activa el modo organizador')};
 const detail=(id:string)=>rpc<{partido:Partido;eventos:EventoPartido[];participaciones:ParticipacionPartido[]}>('py_detalle_partido',{p_partido:id});
 const obtenerPartidos=async(id:string)=>(await rows<Partido>('official_matches',{tournament_id:id})).sort((a,b)=>a.ronda-b.ronda||a.orden-b.orden);
 const obtenerEquipos=async(id:string)=>(await listarInscripcionesRemotas(id)).filter(x=>x.estado==='aprobada');
 const repo={
  async listarTorneos(){return (await listarTorneosRemotos()).filter(t=>!['borrador','cancelado'].includes(t.estado))},
  obtenerEquipos,obtenerPartidos,
  async obtenerPartido(id:string){return (await detail(id)).partido},
  async obtenerEventos(id:string){return (await detail(id)).eventos},
  async obtenerParticipaciones(id:string){return (await detail(id)).participaciones},
  async generarLlaves(id:string){role();await rpc('py_generar_llaves',{p_torneo:id});return obtenerPartidos(id)},
  async iniciarTorneo(id:string){role();await rpc('py_iniciar_torneo',{p_torneo:id})},
  async iniciarPartido(id:string){await rpc('py_iniciar_partido',{p_partido:id})},
  async asignarArbitro(id:string,u:string){role();await rpc('py_asignar_arbitro',{p_partido:id,p_usuario:u})},
  async registrarParticipacion(id:string,p:string,participo:boolean){await rpc('py_registrar_participacion',{p_partido:id,p_jugador:p,p_participo:participo})},
  async registrarEvento(d:Omit<EventoPartido,'id'|'creadoEn'>){const e=await rpc<string>('py_registrar_evento',{p_partido:d.matchId,p_jugador:d.registrationPlayerId,p_tipo:d.tipo,p_minuto:d.minuto,p_asistidor:d.asistidorRegistrationPlayerId});return required((await detail(d.matchId)).eventos.find(x=>x.id===e))},
  async eliminarEvento(id:string){await rpc('py_eliminar_evento',{p_evento:id})},
  async finalizarPartido(id:string,p?:{local:number;visitante:number}){await rpc('py_finalizar_partido',{p_partido:id,p_penales_local:p?.local??null,p_penales_visitante:p?.visitante??null});return (await detail(id)).partido},
  async obtenerEstadisticasTorneo(id:string){const [equipos,partidos]=await Promise.all([obtenerEquipos(id),obtenerPartidos(id)]);const d=await Promise.all(partidos.filter(p=>p.estado==='finalizado').map(p=>detail(p.id)));return stats({torneos:[],equipos,partidos,eventos:d.flatMap(x=>x.eventos),participaciones:d.flatMap(x=>x.participaciones),elo:[],insignias:[]},id)},
  obtenerEstadisticasPerfil:(u:string)=>rpc<EstadisticasPerfil>('py_estadisticas_perfil',{p_usuario:u}),
  obtenerInsignias:(u:string)=>rpc<InsigniaUsuario[]>('py_insignias_perfil',{p_usuario:u}),
  async obtenerHistorialElo(u:string){if(u!==actor)throw new Error('Solo historial propio');return rpc<MovimientoElo[]>('py_historial_elo')},
 } satisfies CompeticionRepository & EstadisticasRepository & Record<string,unknown>;
 return repo;
}
