import { useCallback,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator,Text,View,StyleSheet } from 'react-native';
import { createRepository } from '@/features/competicion/remoteRepository';
import { nivelTexto,division } from '@/features/competicion/niveles';
import { rows } from '@/features/shared/remote';
import type { EstadisticasPerfil,Partido } from '@/contracts/pelotaya';
import { useSesion } from '@/context/SesionContext';
import { DashboardMenu,colors,styles,type DashboardAction } from '@/components/sport/FinalDashboard';
const jugador:DashboardAction[]=[
 {title:'ELO de amigos',detail:'Clasificación privada por grupo',icon:'people-outline',href:'/actividad'},
 {title:'Mi rendimiento',detail:'Estadísticas oficiales e historial ELO',icon:'trending-up-outline',href:'/competicion/rendimiento'},
 {title:'Mis insignias',detail:'Logros deportivos obtenidos',icon:'medal-outline',href:'/competicion/insignias'},
 {title:'Rankings deportivos',detail:'Consulta goleadores, asistidores y MVP',icon:'podium-outline',href:'/competicion/rankings'},
];
const organizador:DashboardAction[]=[
 {title:'Llaves y partidos',detail:'Gestiona los encuentros oficiales',icon:'football-outline',href:'/competicion'},
 {title:'Estadísticas competitivas',detail:'Indicadores y resultados por torneo',icon:'stats-chart-outline',href:'/competicion/estadisticas'},
 {title:'Rankings y MVP',detail:'Goleadores y asistidores del torneo',icon:'podium-outline',href:'/competicion/rankings'},
 {title:'Campeones',detail:'Consulta los resultados finales',icon:'trophy-outline',href:'/competicion/campeon'},
];
export default function StatsScreen(){
 const {usuario,rolActivo,puedeOrganizar}=useSesion();
 const org=rolActivo==='organizador'&&puedeOrganizar;
 return org?<DashboardMenu title="Estadísticas competitivas" subtitle="Analiza tus competiciones oficiales." items={organizador}/>:<Rendimiento key={usuario?.id??'sin-sesion'} userId={usuario?.id}/>;
}
function Rendimiento({userId}:{userId?:string}){
 const [perfil,setPerfil]=useState<EstadisticasPerfil|null>(null);
 const [partidos,setPartidos]=useState<Partido[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');const [refError,setRefError]=useState('');
 useFocusEffect(useCallback(()=>{
  let activo=true;setPerfil(null);setPartidos([]);setError('');setLoading(!!userId);
  if(!userId)return;
  const repo=createRepository(userId,false);
  repo.obtenerEstadisticasPerfil(userId).then(p=>{if(activo)setPerfil(p)}).catch(e=>{if(activo)setError(e instanceof Error?e.message:String(e))}).finally(()=>{if(activo)setLoading(false)});
  // Arbitraje es una autorización por partido, independiente del rol organizador.
  const consultar=()=>rows<Partido>('official_matches',{arbitro_id:userId}).then(m=>{if(activo){setPartidos(m.filter(x=>x.estado!=='finalizado'));setRefError('');}}).catch(e=>{if(activo)setRefError(e instanceof Error?e.message:String(e));});
  void consultar();const timer=setInterval(()=>void consultar(),5000);
  return()=>{activo=false;clearInterval(timer);};
 },[userId]));
 const acciones:DashboardAction[]=[{title:'Mis partidos como árbitro',detail:refError?'No se pudo consultar. Abre para reintentar.':`${partidos.length} encuentros asignados · Abrir`,icon:'flag-outline',href:'/competicion'},...jugador];
 return <DashboardMenu title="Mi rendimiento" subtitle="Consulta tu progreso y tus logros deportivos." items={acciones}>
  {loading?<ActivityIndicator color={colors.green}/>:error?<Text accessibilityRole="alert" style={{color:'#F87171'}}>{error}</Text>:perfil?<><View style={local.elo}><Text style={styles.eyebrow}>ELO OFICIAL · TORNEOS</Text><Text style={local.value}>{nivelTexto(perfil.elo)} / 10</Text><Text style={styles.detail}>{division(perfil.elo)}</Text></View><View style={local.grid}>{([['Partidos',perfil.partidos],['Goles',perfil.goles],['Asistencias',perfil.asistencias],['Victorias',perfil.victorias]] as const).map(([label,v])=><View key={label} style={local.kpi}><Text style={local.number}>{v}</Text><Text style={styles.detail}>{label}</Text></View>)}</View></>:<Text style={styles.detail}>Inicia sesión para consultar tus estadísticas.</Text>}
 </DashboardMenu>;
}
const local=StyleSheet.create({elo:{backgroundColor:'#253322',borderRadius:18,padding:22,alignItems:'center',gap:6},value:{color:colors.green,fontSize:34,fontWeight:'900'},grid:{flexDirection:'row',flexWrap:'wrap',gap:10},kpi:{flexBasis:'46%',flexGrow:1,backgroundColor:colors.surface,borderRadius:14,padding:15},number:{color:colors.green,fontWeight:'800',fontSize:25}});
