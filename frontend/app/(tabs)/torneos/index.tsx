import { useCallback,useState } from 'react';
import { ScrollView,Text,View } from 'react-native';
import { useFocusEffect,useRouter } from 'expo-router';
import { PrimaryButton } from '@/components/sport';
import { TorneoInput } from '@/components/sport/TorneoInput';
import { useSesion } from '@/context/SesionContext';
import { listarTorneos,operar,mensajeTorneo,type Torneo } from '@/services/torneos';
import { ScreenStyles as s } from '@/theme';
export default function TorneosScreen(){
 const {usuario}=useSesion(); const router=useRouter(); const [items,setItems]=useState<Torneo[]>([]); const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const [nombre,N]=useState(''); const [zona,Z]=useState(''); const [fecha,F]=useState(''); const [filtro,Q]=useState('');
 const cargar=useCallback(async()=>{try{setItems(await listarTorneos());setError('');}catch(e){setError(mensajeTorneo(e));}},[]);
 useFocusEffect(useCallback(()=>{void cargar();},[cargar]));
 async function crear(){if(busy)return;setBusy(true);try{const id=await operar('crear',null,{nombre,zona,fecha});N('');Z('');F('');router.push(`/torneos/${id}`);}catch(e){setError(mensajeTorneo(e));}finally{setBusy(false);}}
 return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"><Text style={s.eyebrow}>{usuario?.rol==='admin'?'ORGANIZADOR':'JUGADOR'}</Text><Text style={s.title}>Torneos de fútbol</Text><Text style={s.subtitle}>Encuentra torneos por distrito o zona.</Text>
 {usuario?.rol==='admin'&&<View style={s.panel}><Text style={s.heading}>Crear torneo</Text><TorneoInput label="Nombre" value={nombre} onChangeText={N}/><TorneoInput label="Distrito o zona" value={zona} onChangeText={Z}/><TorneoInput label="Fecha (AAAA-MM-DD)" value={fecha} onChangeText={F}/><PrimaryButton label="Guardar borrador" disabled={busy||nombre.trim().length<3||zona.trim().length<2||!/^\d{4}-\d{2}-\d{2}$/.test(fecha)} onPress={()=>void crear()}/></View>}
 <TorneoInput label="Buscar por zona o nombre" value={filtro} onChangeText={Q}/><PrimaryButton label="Actualizar torneos" variant="secondary" onPress={()=>void cargar()}/>{!!error&&<Text accessibilityRole="alert" style={s.notice}>{error}</Text>}
 {items.filter(t=>`${t.nombre} ${t.zona}`.toLowerCase().includes(filtro.toLowerCase())).map(t=><View key={t.id} style={s.panel}><Text style={s.heading}>{t.nombre}</Text><Text style={s.subtitle}>{t.zona} · {t.fecha}</Text><Text style={s.notice}>{t.publicado?'Publicado':'Borrador'} · {t.equipos.length}/8 equipos</Text><PrimaryButton label="Ver torneo" onPress={()=>router.push(`/torneos/${t.id}`)}/></View>)}{!items.length&&!error&&<Text style={s.subtitle}>Todavía no hay torneos disponibles.</Text>}</ScrollView>;
}
