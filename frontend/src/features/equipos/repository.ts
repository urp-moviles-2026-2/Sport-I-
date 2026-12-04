import {useMemo} from 'react';
import {useSesion} from '@/context/SesionContext';
import {crearEquiposRemoto} from './remoteRepository';
export function useEquiposRepository(){
 const {usuario,estado}=useSesion();const userId=usuario?.id??null;
 const repository=useMemo(()=>crearEquiposRemoto(userId),[userId]);
 return {repository,usuario,userId,listo:estado==='conSesion'&&!!userId,cargando:estado==='cargando',error:null as string|null};
}
