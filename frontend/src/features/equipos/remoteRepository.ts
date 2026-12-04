import type {Equipo,EquipoDetalle,InvitacionEquipo,TransferenciaCapitania} from '@/contracts/pelotaya';
import type {EquiposRepositoryExtendido} from './mockRepository';
import {rpc,rpcRow,rows,required} from '../shared/remote';
export function crearEquiposRemoto(actor:string|null):EquiposRepositoryExtendido {
 let preview:EquipoDetalle|null=null;
 const list=()=>rpc<EquipoDetalle[]>('py_mis_equipos');
 const repo:EquiposRepositoryExtendido={
  async listarMisEquipos(userId){if(!actor||userId!==actor)throw new Error('Sin permiso');return list()},
  async obtenerEquipo(teamId){const e=(await list()).find(e=>e.id===teamId);return e??required(preview?.id===teamId?preview:undefined)},
  async crearEquipo(d){const id=await rpc<string>('py_crear_equipo',{p_nombre:d.nombre,p_modalidad:d.modalidad,p_escudo:d.escudoUrl});return required((await list()).find(e=>e.id===id))},
  async agregarInvitado(id,nombre,dorsal){await rpc('py_agregar_invitado',{p_equipo:id,p_nombre:nombre,p_dorsal:dorsal})},
  async expulsarIntegrante(id,member){await rpc('py_expulsar_integrante',{p_equipo:id,p_integrante:member})},
  generarInvitacion:id=>rpcRow<InvitacionEquipo>('py_generar_invitacion',{p_equipo:id}),
  async validarInvitacion(codigo){const r=await rpc<{invitacion:InvitacionEquipo;equipo:EquipoDetalle}>('py_previsualizar_invitacion',{p_codigo:codigo});preview=r.equipo;return r.invitacion},
  async aceptarInvitacion(codigo,userId){if(!actor||actor!==userId)throw new Error('Inicia sesión con tu cuenta');await rpc('py_aceptar_invitacion_auto',{p_codigo:codigo});preview=null},
  async aceptarComoInvitado(){throw new Error('Inicia sesión para aceptar el código. El capitán puede registrar invitados manualmente.')},
  async revocarInvitacion(id){await rpc('py_revocar_invitacion',{p_id:id})},
  editarEquipo:(id,d)=>rpcRow<Equipo>('py_editar_equipo',{p_equipo:id,p_nombre:d.nombre,p_escudo:d.escudoUrl}),
  listarInvitaciones:id=>rows<InvitacionEquipo>('team_invitations',{team_id:id}),
  async solicitarTransferenciaCapitania(id,userId){const transfer=await rpc<string>('py_transferir_capitania',{p_equipo:id,p_nuevo:userId});return required((await rows<TransferenciaCapitania>('captain_transfers',{id:transfer}))[0])},
  listarTransferenciasCapitania:()=>rows<TransferenciaCapitania>('captain_transfers'),
  async responderTransferenciaCapitania(id,aceptar){await rpc('py_resolver_capitania',{p_id:id,p_aceptar:aceptar})},
 };return repo;
}
