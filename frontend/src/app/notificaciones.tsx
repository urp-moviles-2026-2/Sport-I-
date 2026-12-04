import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/sport';
import { useSesion } from '@/context/SesionContext';
import { obtenerSolicitud } from '@/services/usuarios';
import { comunidadRepository, modificarComunidad } from '@/features/comunidad/repository';
import type { Aviso } from '@/features/comunidad/model';
import { c, Tarjeta } from '@/features/comunidad/ui';
export default function NotificacionesScreen(){
  const {usuario}=useSesion();
  if(!usuario)return null;
  return <Bandeja key={usuario.id} userId={usuario.id}/>;
}
function Bandeja({userId}:{userId:string}){
  const [avisos,setAvisos]=useState<Aviso[]>([]);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState('');
  const [ocupado,setOcupado]=useState(false);
  const cargar=useCallback(async()=>{
    setCargando(true);setError('');
    try {
      let datos=await comunidadRepository.cargar(userId);
      try {
        const s=await obtenerSolicitud(userId);
        if(s){const id=`solicitud-${s.id}-${s.estado}`;if(!datos.avisos.some(a=>a.id===id))datos=await modificarComunidad(userId,d=>d.avisos.some(a=>a.id===id)?d:{...d,avisos:[{id,titulo:'Solicitud de organizador',mensaje:`${s.nombre_organizacion}: ${s.estado}`,fecha:new Date().toISOString(),leida:false},...d.avisos]});}
      } catch {setError('No se pudo consultar el estado remoto de la solicitud.');}
      setAvisos(datos.avisos);
    } catch {setError('No se pudo cargar la bandeja. Revisa la conexión.');} finally {setCargando(false);}
  },[userId]);
  useFocusEffect(useCallback(()=>{void cargar();},[cargar]));
  const marcar=async(id?:string)=>{setOcupado(true);try{setAvisos((await modificarComunidad(userId,d=>({...d,avisos:d.avisos.map(a=>!id||a.id===id?{...a,leida:true}:a)}))).avisos);}catch{setError('No se pudo guardar la lectura.');}finally{setOcupado(false);}};
  return <SafeAreaView style={c.page} edges={['left','right','bottom']}><ScrollView contentContainerStyle={c.content}><Text style={c.title}>Notificaciones</Text><Text style={c.muted}>Bandeja local · {avisos.filter(a=>!a.leida).length} sin leer. El estado de organizador se consulta en Supabase.</Text><PrimaryButton label="Actualizar" variant="secondary" disabled={cargando||ocupado} onPress={()=>void cargar()}/><PrimaryButton label="Marcar todas como leídas" variant="secondary" disabled={ocupado||cargando||!avisos.some(a=>!a.leida)} onPress={()=>void marcar()}/>{cargando&&<ActivityIndicator color="#BEF829"/>}{!!error&&<Text style={c.error}>{error}</Text>}{!cargando&&!avisos.length&&<Text style={c.text}>Todavía no tienes avisos.</Text>}{avisos.map(a=><Tarjeta key={a.id}><Text style={c.heading}>{a.leida?'':'● '}{a.titulo}</Text><Text style={c.text}>{a.mensaje}</Text><Text style={c.muted}>{new Date(a.fecha).toLocaleString()}</Text>{!a.leida&&<PrimaryButton label="Marcar como leída" variant="secondary" disabled={ocupado||cargando} onPress={()=>void marcar(a.id)}/>}</Tarjeta>)}</ScrollView></SafeAreaView>;
}
