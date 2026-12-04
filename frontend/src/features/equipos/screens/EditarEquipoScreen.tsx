import { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
  type Href,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import type { EquipoDetalle } from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

export default function EditarEquipoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useEquiposRepository();

  const [equipo, setEquipo] =
    useState<EquipoDetalle | null>(null);

  const [nombre, setNombre] = useState('');
  const [escudoUrl, setEscudoUrl] = useState('');

  const [cargandoEquipo, setCargandoEquipo] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorImagen, setErrorImagen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bloqueo = useRef(false);

  useEffect(() => {
    let activo = true;

    setEquipo(null);
    setError(null);

    if (!listo || !id) {
      setCargandoEquipo(false);
      return;
    }

    setCargandoEquipo(true);

    repository
      .obtenerEquipo(id)
      .then((datos) => {
        if (!activo) return;

        setEquipo(datos);
        setNombre(datos.nombre);
        setEscudoUrl(datos.escudoUrl ?? '');
        setErrorImagen(false);
      })
      .catch((e: unknown) => {
        if (activo) {
          setError(
            e instanceof Error
              ? e.message
              : 'No se pudo cargar el equipo.'
          );
        }
      })
      .finally(() => {
        if (activo) setCargandoEquipo(false);
      });

    return () => {
      activo = false;
    };
  }, [repository, listo, id]);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/equipos' as Href);
    }
  }

  const esCapitan =
    listo && equipo?.capitanId === userId;

  const hayCambios =
    nombre.trim() !== equipo?.nombre ||
    escudoUrl.trim() !== (equipo?.escudoUrl ?? '');

  async function guardar() {
    if (!equipo || !esCapitan || bloqueo.current) return;

    const nombreLimpio = nombre.trim();
    const urlLimpia = escudoUrl.trim();

    if (nombreLimpio.length < 3 || nombreLimpio.length > 50) {
      setError('El nombre debe tener entre 3 y 50 caracteres.');
      return;
    }

    if (urlLimpia && !/^https?:\/\/\S+$/i.test(urlLimpia)) {
      setError('Ingresa una URL válida para el escudo.');
      return;
    }

    bloqueo.current = true;
    setGuardando(true);
    setError(null);

    try {
      await repository.editarEquipo(equipo.id, {
        nombre: nombreLimpio,
        escudoUrl: urlLimpia || null,
      });

      Alert.alert(
        'Equipo actualizado',
        'Los cambios se guardaron correctamente.',
        [{ text: 'Continuar', onPress: volver }],
        { cancelable: false }
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudieron guardar los cambios.'
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  if (cargando || (listo && cargandoEquipo)) {
    return (
      <SafeAreaView style={s.page}>
        <View style={local.center}>
          <ActivityIndicator size="large" color="#A3E635" />
          <Text style={s.subtitle}>Cargando equipo...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!equipo || !esCapitan) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, local.content]}>
          <Text style={s.title}>Editar equipo</Text>

          <Text style={local.error}>
            {errorSesion ??
              error ??
              'Solo el capitán puede editar el equipo.'}
          </Text>

          <PrimaryButton
            label="Volver"
            variant="secondary"
            onPress={volver}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, local.content]}
        keyboardShouldPersistTaps="handled"
      >
        <PrimaryButton
          label="‹ Volver"
          variant="secondary"
          disabled={guardando}
          onPress={volver}
        />

        <Text style={s.eyebrow}>PELOTAYA · GESTIÓN</Text>
        <Text style={local.title}>Editar equipo</Text>

        <Text style={s.subtitle}>
          Personaliza la identidad de tu equipo.
        </Text>

        <View style={local.preview}>
          <View style={local.shield}>
            {escudoUrl.trim() && !errorImagen ? (
              <Image
                source={{ uri: escudoUrl.trim() }}
                style={local.image}
                onError={() => setErrorImagen(true)}
              />
            ) : (
              <Text style={local.initials}>
                {nombre.trim().slice(0, 2).toUpperCase() || 'FC'}
              </Text>
            )}
          </View>

          <Text style={local.teamName}>
            {nombre.trim() || 'Nombre del equipo'}
          </Text>

          <Text style={s.subtitle}>
            Fútbol {equipo.modalidad}
          </Text>
        </View>

        <View style={local.card}>
          <Text style={local.label}>Nombre del equipo</Text>

          <TextInput
            value={nombre}
            onChangeText={setNombre}
            maxLength={50}
            editable={!guardando}
            placeholder="Nombre del equipo"
            placeholderTextColor="#94A398"
            style={local.input}
          />

          <Text style={local.counter}>
            {nombre.length}/50 caracteres
          </Text>

          <Text style={local.label}>URL del escudo</Text>

          <TextInput
            value={escudoUrl}
            onChangeText={(valor) => {
              setEscudoUrl(valor);
              setErrorImagen(false);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!guardando}
            placeholder="https://..."
            placeholderTextColor="#94A398"
            style={local.input}
          />

          {errorImagen && (
            <Text style={local.error}>
              No se pudo cargar la imagen del escudo.
            </Text>
          )}

          <PrimaryButton
            label="Quitar escudo"
            variant="secondary"
            disabled={guardando || !escudoUrl}
            onPress={() => {
              setEscudoUrl('');
              setErrorImagen(false);
            }}
          />
        </View>

        <View style={local.card}>
          <Text style={local.label}>Modalidad del equipo</Text>

          <Text style={local.green}>
            Fútbol {equipo.modalidad}
          </Text>

          <Text style={s.subtitle}>
            La modalidad es permanente y no puede modificarse.
          </Text>
        </View>

        <View style={local.card}>
          <Text style={local.green}>Historial protegido</Text>

          <Text style={s.subtitle}>
            Los cambios no modificarán las plantillas oficiales
            ni las inscripciones históricas de los torneos.
          </Text>
        </View>

        {error && (
          <Text style={local.error}>{error}</Text>
        )}

        <PrimaryButton
          label={guardando ? 'Guardando...' : 'Guardar cambios'}
          disabled={
            guardando ||
            !hayCambios ||
            nombre.trim().length < 3
          }
          onPress={() => void guardar()}
        />

        <PrimaryButton
          label="Cancelar"
          variant="secondary"
          disabled={guardando}
          onPress={volver}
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  preview: {
    alignItems: 'center',
    padding: 24,
    gap: 12,
    borderRadius: 20,
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
  },
  shield: {
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: '#263D20',
    borderWidth: 1,
    borderColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    color: '#A3E635',
    fontSize: 38,
    fontWeight: '900',
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: '#101510',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
  },
  counter: {
    color: '#94A398',
    fontSize: 12,
    textAlign: 'right',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});