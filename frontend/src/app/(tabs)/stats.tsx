import { useCallback,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSesion } from '@/context/SesionContext';
import { listarTorneos } from '@/services/torneos';
import { useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { useAppSelector } from '@/store/hooks';
import { selectPichangas } from '@/store/pichangasSlice';
import { ScreenStyles as s } from '@/theme';
import { PrimaryButton } from '@/components/sport';
export default function StatsScreen() {
  const router = useRouter();
  const {usuario}=useSesion();
  const [stats,S]=useState({partidos:0,gol:0,amarilla:0,roja:0}); const [error,E]=useState('');
  useFocusEffect(useCallback(()=>{let activo=true; listarTorneos().then(ts=>{if(!activo)return; const ps=ts.flatMap(t=>{const ids=t.equipos.filter(e=>e.jugadores.some(j=>j.id===usuario?.id)).map(e=>e.id);return t.partidos.filter(p=>p.marcador&&(ids.includes(p.a||'')||ids.includes(p.b||'')));}); const ev=ps.flatMap(p=>p.eventos).filter(e=>e.jugador===usuario?.id); S({partidos:ps.length,gol:ev.filter(e=>e.tipo==='gol').length,amarilla:ev.filter(e=>e.tipo==='amarilla').length,roja:ev.filter(e=>e.tipo==='roja').length});E('');}).catch(()=>{if(activo)E('No se pudieron cargar las estadísticas de torneos.');});return()=>{activo=false;};},[usuario?.id]));
  const items = useAppSelector(selectPichangas);
  return <ScrollView style={s.page} contentContainerStyle={s.content}>
    <Text style={s.title}>Mis estadísticas</Text><PrimaryButton label="Estadísticas competitivas" onPress={() => router.push('/competicion/estadisticas' as never)} /><PrimaryButton label="Rankings deportivos" variant="secondary" onPress={() => router.push('/competicion/rankings' as never)} /><PrimaryButton label="Mi rendimiento e historial ELO" variant="secondary" onPress={() => router.push('/competicion/rendimiento' as never)} /><PrimaryButton label="Mis insignias" variant="secondary" onPress={() => router.push('/competicion/insignias' as never)} />
    <Text style={s.subtitle}>Torneos en los que participas con tu cuenta registrada.</Text>
    {error ? <Text style={s.notice}>{error}</Text> : <><Text style={s.heading}>{stats.partidos} partidos finalizados</Text><Text style={s.notice}>{stats.gol} goles · {stats.amarilla} amarillas · {stats.roja} rojas</Text></>}
    <Text style={s.heading}>Mi actividad de pichangas</Text>
    <Text style={s.subtitle}>Resumen de tus pichangas guardadas en este dispositivo.</Text>
    <Text style={s.heading}>{items.length} pichangas registradas</Text>
    <Text style={s.notice}>{items.filter(p => p.estado === 'abierta').length} abiertas</Text>
    <Text style={s.notice}>{items.filter(p => p.estado === 'completa').length} completas</Text>
    <Text style={s.subtitle}>{items.filter(p => p.estado === 'cancelada').length} canceladas</Text>
    <Text style={s.subtitle}>Los conteos se actualizan al crear, cambiar el estado o eliminar.</Text>
    <PrimaryButton label="Crear pichanga" onPress={() => router.push('/crear')} />
    <PrimaryButton label="Ver mis pichangas" variant="secondary" onPress={() => router.push('/')} />
    <PrimaryButton label="Ver mi perfil" variant="secondary" onPress={() => router.push('/perfil')} />
  </ScrollView>;
}
