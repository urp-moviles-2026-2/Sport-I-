import {useMemo} from 'react';
import {useSesion} from '@/context/SesionContext';
import {crearTorneosRemoto} from './remoteRepository';
export function useTorneosRepository(){
 const {usuario,estado,puedeOrganizar:permiso,rolActivo}=useSesion();const userId=usuario?.id??null;
 const puedeOrganizar=permiso&&rolActivo==='organizador';
 const repository=useMemo(()=>crearTorneosRemoto(userId,puedeOrganizar),[userId,puedeOrganizar]);
 return {repository,usuario,userId,rolActivo,puedeOrganizar,listo:estado==='conSesion'&&!!userId,cargando:estado==='cargando',error:null as string|null};
}
