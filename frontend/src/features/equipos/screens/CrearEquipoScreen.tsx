import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useRouter, type Href } from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';

import { ScreenStyles as s } from '@/theme';

import type { Modalidad } from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

export default function CrearEquipoScreen() {
  const router = useRouter();

  const {
    repository,
    usuario,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useEquiposRepository();

  const [nombre, setNombre] = useState('');

  const [modalidad, setModalidad] =
    useState<Modalidad>(5);

  const [guardando, setGuardando] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const enviando = useRef(false);

  async function crearEquipo() {
    if (enviando.current) {
      return;
    }

    if (!userId || !listo) {
      setError('Debes iniciar sesión.');
      return;
    }

    const nombreLimpio = nombre.trim();

    if (nombreLimpio.length < 3) {
      setError(
        'El nombre debe tener al menos 3 caracteres.'
      );
      return;
    }

    if (nombreLimpio.length > 50) {
      setError(
        'El nombre no puede superar 50 caracteres.'
      );
      return;
    }

    enviando.current = true;
    setGuardando(true);
    setError(null);

    try {
      await repository.crearEquipo({
        nombre: nombreLimpio,
        modalidad,
        escudoUrl: null,
        capitanId: userId,
      });

      Alert.alert(
        '¡Equipo creado!',
        'Ya eres capitán de tu nuevo equipo.',
        [
          {
            text: 'Continuar',
            onPress: () =>
              router.replace('/equipos' as Href),
          },
        ],
        { cancelable: false }
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo crear el equipo.'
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
        <Pressable
          disabled={guardando}
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text style={local.link}>
            ‹ Volver
          </Text>
        </Pressable>

        <Text style={s.eyebrow}>
          PELOTAYA · NUEVO EQUIPO
        </Text>

        <Text style={s.title}>
          Crea tu equipo
        </Text>

        <Text style={s.subtitle}>
          Todo gran equipo comienza con una idea.
        </Text>

        <View style={local.logoContainer}>
          <View style={local.logo}>
            <Text style={local.logoText}>
              {nombre.trim()
                ? nombre.trim().slice(0, 2).toUpperCase()
                : 'FC'}
            </Text>
          </View>

          <Text style={s.subtitle}>
            Identidad de tu equipo
          </Text>
        </View>

        <View style={local.field}>
          <Text style={local.label}>
            Nombre del equipo
          </Text>

          <TextInput
            value={nombre}
            onChangeText={(texto) => {
              setNombre(texto);
              setError(null);
            }}
            placeholder="Ej. Los Galácticos FC"
            placeholderTextColor="#829084"
            maxLength={50}
            editable={!guardando}
            autoCapitalize="words"
            style={local.input}
          />

          <Text style={local.counter}>
            {nombre.length}/50
          </Text>
        </View>

        <View style={local.field}>
          <Text style={local.label}>
            Modalidad
          </Text>

          <View style={local.options}>
            {([5, 7] as const).map((item) => (
              <Pressable
                key={item}
                disabled={guardando}
                accessibilityRole="button"
                accessibilityState={{
                  selected: modalidad === item,
                }}
                onPress={() => setModalidad(item)}
                style={[
                  local.option,
                  modalidad === item &&
                    local.optionActive,
                ]}
              >
                <Text
                  style={[
                    local.optionNumber,
                    modalidad === item &&
                      local.activeText,
                  ]}
                >
                  {item}
                </Text>

                <Text style={local.label}>
                  Fútbol {item}
                </Text>

                <Text style={s.subtitle}>
                  {item} titulares
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.subtitle}>
            La modalidad no podrá cambiarse
            después de crear el equipo.
          </Text>
        </View>

        <View style={local.info}>
          <Text style={local.infoTitle}>
            Capitán del equipo
          </Text>

          <Text style={local.label}>
            {usuario?.nombre ?? 'Usuario'}
          </Text>

          <Text style={s.subtitle}>
            Podrás gestionar jugadores, compartir
            invitaciones e inscribir a tu equipo
            en torneos.
          </Text>
        </View>

        {(error || errorSesion) && (
          <Text style={local.error}>
            {error || errorSesion}
          </Text>
        )}

        {(guardando || cargando) && (
          <ActivityIndicator
            color="#A3E635"
            size="large"
          />
        )}

        <PrimaryButton
          label={
            guardando
              ? 'Creando equipo...'
              : 'Crear equipo'
          }
          disabled={
            guardando ||
            !listo ||
            nombre.trim().length < 3
          }
          onPress={() => {
            void crearEquipo();
          }}
        />

        <PrimaryButton
          label="Cancelar"
          variant="secondary"
          disabled={guardando}
          onPress={() => router.back()}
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
  link: {
    color: '#A3E635',
    fontSize: 16,
    fontWeight: '600',
  },
  logoContainer: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: '#263D20',
    borderWidth: 2,
    borderColor: '#A3E635',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    color: '#A3E635',
    fontSize: 36,
    fontWeight: '900',
  },
  field: {
    gap: 10,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 16,
    padding: 15,
  },
  counter: {
    color: '#829084',
    fontSize: 12,
    textAlign: 'right',
  },
  options: {
    flexDirection: 'row',
    gap: 12,
  },
  option: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#304032',
    backgroundColor: '#19231B',
    alignItems: 'center',
    gap: 6,
  },
  optionActive: {
    borderColor: '#A3E635',
    backgroundColor: '#263D20',
  },
  optionNumber: {
    color: '#829084',
    fontSize: 36,
    fontWeight: '800',
  },
  activeText: {
    color: '#A3E635',
  },
  info: {
    padding: 16,
    gap: 8,
    borderRadius: 16,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
  },
  infoTitle: {
    color: '#A3E635',
    fontWeight: '700',
    fontSize: 14,
  },
  error: {
    color: '#F87171',
    fontSize: 14,
  },
});