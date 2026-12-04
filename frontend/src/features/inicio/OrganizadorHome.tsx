
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { resumenOrganizador } from '@/features/torneos/remoteRepository';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { SafeAreaView } from
  'react-native-safe-area-context';

import {
  PrimaryButton,
  IconButton,
} from '@/components/sport';

import { useSesion } from '@/context/SesionContext';

export default function OrganizadorHome() {
  const router = useRouter();
  const { perfil, usuario } = useSesion();

  const [resumen, setResumen] = useState<Awaited<ReturnType<typeof resumenOrganizador>> | null>(null);
  const [error, setError] = useState('');
  const userId = usuario?.id;
  useFocusEffect(useCallback(() => {
    let activo = true; setResumen(null); setError('');
    if (!userId) return;
    resumenOrganizador(userId).then(r => { if (activo) setResumen(r); }).catch(e => { if (activo) setError(e instanceof Error ? e.message : String(e)); });
    return () => { activo = false; };
  }, [userId]));
  const indicadores = [
    { nombre: 'Torneos', valor: resumen?.torneos ?? '—', icono: '🏆' },
    { nombre: 'Inscripciones', valor: resumen?.inscripciones ?? '—', icono: '📋' },
    { nombre: 'Partidos', valor: resumen?.partidos ?? '—', icono: '⚽' },
    { nombre: 'Jugadores', valor: resumen?.jugadores ?? '—', icono: '👥' },
  ];

  return (
    <SafeAreaView
      style={styles.page}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.brand}>PELOTAYA</Text>

            <Text style={styles.subtitle}>
              MODO ORGANIZADOR
            </Text>
          </View>

          <IconButton
            symbol="🔔"
            label="Notificaciones"
            size="sm"
            onPress={() =>
              router.push('/notificaciones')
            }
          />
        </View>

        <Text style={styles.title}>
          Hola, {perfil?.nombre ?? usuario?.nombre}
        </Text>

        <Text style={styles.subtitle}>
          Bienvenido a tu panel de gestión deportiva.
        </Text>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>
            PELOTAYA COMPETICIONES
          </Text>

          <Text style={styles.heroTitle}>
            Organiza tu próximo campeonato
          </Text>

          <Text style={styles.subtitle}>
            Gestiona equipos, competiciones y
            resultados desde un solo lugar.
          </Text>

          <PrimaryButton
            label="Gestionar torneos"
            onPress={() => router.push('/gestion-torneos')}
          />
        </View>

        <Text style={styles.sectionTitle}>
          Resumen deportivo
        </Text>

        <View style={styles.grid}>
          {indicadores.map((item) => (
            <View
              key={item.nombre}
              style={styles.kpi}
            >
              <Text style={styles.emoji}>
                {item.icono}
              </Text>

              <Text style={styles.kpiValue}>
                {item.valor}
              </Text>

              <Text style={styles.subtitle}>
                {item.nombre}
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.info}>
          {error || "Indicadores de tus torneos registrados en Supabase."}
        </Text>

        <PrimaryButton label="Llaves y partidos" onPress={() => router.push("/competicion")} />
        <Text style={styles.sectionTitle}>
          Accesos rápidos
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Mis competiciones
          </Text>

          <Text style={styles.subtitle}>
            Consulta y administra tus torneos.
          </Text>

          <PrimaryButton
            label="Ver torneos"
            variant="secondary"
            onPress={() => router.push('/gestion-torneos')}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Asistente inteligente
          </Text>

          <Text style={styles.subtitle}>
            Consulta información y recibe ayuda
            con la organización deportiva.
          </Text>

          <PrimaryButton
            label="Consultar asistente IA"
            variant="secondary"
            onPress={() => router.push('/chat')}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D1115',
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brand: {
    fontSize: 26,
    color: '#BEF829',
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 14,
    color: '#A7B1A9',
    lineHeight: 21,
  },
  hero: {
    backgroundColor: '#253322',
    borderRadius: 20,
    padding: 22,
    gap: 14,
    borderWidth: 1,
    borderColor: '#405535',
  },
  eyebrow: {
    color: '#BEF829',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 30,
  },
  sectionTitle: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpi: {
    flexBasis: '46%',
    flexGrow: 1,
    backgroundColor: '#1C2520',
    padding: 18,
    borderRadius: 16,
    gap: 8,
  },
  emoji: {
    fontSize: 25,
  },
  kpiValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#BEF829',
  },
  card: {
    padding: 18,
    gap: 12,
    backgroundColor: '#1C2025',
    borderRadius: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  info: {
    fontSize: 12,
    color: '#89928B',
    lineHeight: 18,
  },
});
