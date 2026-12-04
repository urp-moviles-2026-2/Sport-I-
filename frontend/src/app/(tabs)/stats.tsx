import { useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { useAppSelector } from '@/store/hooks';
import { selectPichangas } from '@/store/pichangasSlice';
import { ScreenStyles as s } from '@/theme';
import { PrimaryButton } from '@/components/sport';
export default function StatsScreen() {
  const router = useRouter();
  const items = useAppSelector(selectPichangas);
  return <ScrollView style={s.page} contentContainerStyle={s.content}>
    <Text style={s.title}>Estadísticas deportivas</Text>
    <Text style={s.subtitle}>Competición integrada localmente. Aún no sincronizada con Supabase.</Text>
    <PrimaryButton label="Llaves y partidos" onPress={() => router.push('/competicion')} />
    <PrimaryButton label="Estadísticas competitivas" onPress={() => router.push('/competicion/estadisticas')} />
    <PrimaryButton label="Rankings deportivos" variant="secondary" onPress={() => router.push('/competicion/rankings')} />
    <PrimaryButton label="Mi rendimiento e historial ELO" variant="secondary" onPress={() => router.push('/competicion/rendimiento')} />
    <PrimaryButton label="Mis insignias" variant="secondary" onPress={() => router.push('/competicion/insignias')} />
    <Text style={s.heading}>Mi actividad de pichangas</Text>
    <Text style={s.subtitle}>{items.length} pichangas registradas en este dispositivo.</Text>
    <PrimaryButton label="Ver mis pichangas" variant="secondary" onPress={() => router.push('/')} />
  </ScrollView>;
}
