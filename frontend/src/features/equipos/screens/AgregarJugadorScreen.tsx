import { useRef, useState } from 'react';

import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import { useEquiposRepository } from '../repository';

export default function AgregarJugadorScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    repository,
    listo,
    error: errorSesion,
  } = useEquiposRepository();

  const [nombre, setNombre] = useState('');
  const [dorsal, setDorsal] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const enviando = useRef(false);

  async function agregar() {
    if (enviando.current || !listo || !id) {
      return;
    }

    if (nombre.trim().length < 2) {
      setError('Ingresa un nombre válido.');
      return;
    }

    const numero = Number(dorsal);

    if (
      !Number.isInteger(numero) ||
      numero < 1 ||
      numero > 99
    ) {
      setError('El dorsal debe estar entre 1 y 99.');
      return;
    }

    enviando.current = true;
    setGuardando(true);
    setError(null);

    try {
      await repository.agregarInvitado(
        id,
        nombre.trim(),
        numero
      );

      Alert.alert(
        'Jugador agregado',
        'El jugador ya forma parte del equipo.',
        [
          {
            text: 'Continuar',
            onPress: () => router.back(),
          },
        ],
        { cancelable: false }
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo agregar al jugador.'
      );
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  }

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          local.content,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <PrimaryButton
          label="Volver"
          variant="secondary"
          disabled={guardando}
          onPress={() => router.back()}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · PLANTILLA
        </Text>

        <Text style={s.title}>
          Agregar jugador
        </Text>

        <Text style={s.subtitle}>
          Incorpora a un compañero que todavía
          no tiene una cuenta en PelotaYa.
        </Text>

        <View style={local.preview}>
          <Text style={local.number}>
            {dorsal || '00'}
          </Text>
          <Text style={local.label}>
            {nombre.trim() || 'Nuevo jugador'}
          </Text>
        </View>

        <Text style={local.label}>
          Nombre del jugador
        </Text>

        <TextInput
          value={nombre}
          onChangeText={(value) => {
            setNombre(value);
            setError(null);
          }}
          placeholder="Ej. Carlos Pérez"
          placeholderTextColor="#829084"
          maxLength={60}
          editable={!guardando}
          style={local.input}
        />

        <Text style={local.label}>
          Número de dorsal
        </Text>

        <TextInput
          value={dorsal}
          onChangeText={(value) => {
            setDorsal(value.replace(/\D/g, ''));
            setError(null);
          }}
          placeholder="Ej. 10"
          placeholderTextColor="#829084"
          keyboardType="number-pad"
          maxLength={2}
          editable={!guardando}
          style={local.input}
        />

        <View style={local.info}>
          <Text style={local.green}>
            Jugador invitado
          </Text>

          <Text style={s.subtitle}>
            Podrá participar en los torneos del equipo.
            Sin una cuenta registrada, no tendrá
            estadísticas personales ni historial propio.
          </Text>
        </View>

        {(error || errorSesion) && (
          <Text style={local.error}>
            {error || errorSesion}
          </Text>
        )}

        <PrimaryButton
          label={
            guardando
              ? 'Agregando...'
              : 'Agregar al equipo'
          }
          disabled={
            guardando ||
            !listo ||
            !id ||
            nombre.trim().length < 2 ||
            !dorsal
          }
          onPress={() => {
            void agregar();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 40,
  },
  preview: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 18,
    backgroundColor: '#19231B',
    gap: 8,
  },
  number: {
    color: '#A3E635',
    fontSize: 56,
    fontWeight: '900',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 12,
    padding: 15,
    color: '#FFFFFF',
    fontSize: 16,
  },
  info: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#19231B',
    gap: 8,
  },
  green: {
    color: '#A3E635',
    fontWeight: '700',
  },
  error: {
    color: '#F87171',
  },
});