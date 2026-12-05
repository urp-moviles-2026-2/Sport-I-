import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { rows } from '@/features/shared/remote';
import type { Partido } from '@/contracts/pelotaya';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/sport';
import { useSesion } from '@/context/SesionContext';
import { listarNotificaciones, marcarNotificaciones, type AvisoRemoto } from '@/services/notificaciones';
import { c, Tarjeta } from '@/features/comunidad/ui';

export default function NotificacionesScreen() {
  const { usuario } = useSesion();
  return usuario ? <Bandeja key={usuario.id} userId={usuario.id} /> : null;
}
function Bandeja({ userId }: { userId: string }) {
  const router = useRouter();
  const [avisos, setAvisos] = useState<AvisoRemoto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const cargar = useCallback(async () => {
    if (lock.current) return;
    lock.current = true; setCargando(true); setError('');
    try { setAvisos(await listarNotificaciones(userId)); }
    catch { setError('No se pudo cargar la bandeja. Revisa la conexión.'); }
    finally { lock.current = false; setCargando(false); }
  }, [userId]);
  useFocusEffect(useCallback(() => { void cargar(); }, [cargar]));
  const marcar = async (id?: string) => {
    if (lock.current) return;
    lock.current = true; setOcupado(true); setError('');
    try {
      await marcarNotificaciones(userId, avisos.filter(a => !a.leida && (!id || a.id === id)).map(a => a.id));
      setAvisos(await listarNotificaciones(userId));
    } catch { setError('No se pudo actualizar la lectura.'); }
    finally { lock.current = false; setOcupado(false); }
  };
  const abrirPartido = async (a: AvisoRemoto) => {
    if (!a.referencia_id || lock.current) return;
    lock.current = true; setOcupado(true); setError('');
    try {
      const [m] = await rows<Partido>('official_matches', {id:a.referencia_id,arbitro_id:userId});
      if (!m) throw new Error('Este partido ya no está asignado a tu cuenta.');
      router.push({pathname:'/competicion',params:{tid:m.tournamentId,mid:m.id,section:'partidos'}} as Href);
    } catch(e) { setError(e instanceof Error?e.message:String(e)); }
    finally { lock.current=false; setOcupado(false); }
  };
  return <SafeAreaView style={c.page} edges={['left','right','bottom']}>
    <ScrollView contentContainerStyle={c.content}>
      <Text style={c.title}>Notificaciones</Text>
      <Text style={c.muted}>Bandeja sincronizada · {avisos.filter(a => !a.leida).length} sin leer entre los últimos 100 avisos.</Text>
      <PrimaryButton label="Actualizar" variant="secondary" disabled={cargando || ocupado} onPress={() => void cargar()} />
      <PrimaryButton label="Marcar visibles como leídas" variant="secondary" disabled={cargando || ocupado || !avisos.some(a => !a.leida)} onPress={() => void marcar()} />
      {cargando && <ActivityIndicator color="#BEF829" />}
      {!!error && <Text style={c.error}>{error}</Text>}
      {!cargando && !error && !avisos.length && <Text style={c.text}>Todavía no tienes avisos.</Text>}
      {avisos.map(a => <Tarjeta key={a.id}>
        <Text style={c.heading}>{a.leida ? '' : '● '}{a.titulo}</Text>
        <Text style={c.text}>{a.mensaje}</Text>
        <Text style={c.muted}>{new Date(a.creado_en).toLocaleString()}</Text>
        {a.tipo==='partido_programado' && a.referencia_id && <PrimaryButton label="Abrir partido asignado" disabled={ocupado || cargando} onPress={()=>void abrirPartido(a)}/>}
        {!a.leida && <PrimaryButton label="Marcar como leída" variant="secondary" disabled={ocupado || cargando} onPress={() => void marcar(a.id)} />}
      </Tarjeta>)}
    </ScrollView>
  </SafeAreaView>;
}
