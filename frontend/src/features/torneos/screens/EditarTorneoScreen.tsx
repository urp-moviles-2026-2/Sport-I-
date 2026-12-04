import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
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

import type { Torneo } from '@/contracts/pelotaya';

import TorneoForm, {
  type DatosFormularioTorneo,
} from '../components/TorneoForm';

import { useTorneosRepository } from '../repository';

export default function EditarTorneoScreen() {
  const router = useRouter();

  const { id } =
    useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    error: errorSesion,
  } = useTorneosRepository();

  const [torneo, setTorneo] =
    useState<Torneo | null>(null);

  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;

    setTorneo(null);
    setError('');

    if (!listo || !puedeOrganizar || !id) {
      setOcupado(false);
      return;
    }

    setOcupado(true);

    repository
      .obtenerTorneo(id)
      .then((datos) => {
        if (!activo) return;

        if (datos.organizadorId !== userId) {
          throw new Error(
            'No eres el propietario de este torneo.'
          );
        }

        if (datos.estado !== 'borrador') {
          throw new Error(
            'Solo puedes editar torneos en borrador.'
          );
        }

        setTorneo(datos);
      })
      .catch((e: unknown) => {
        if (activo) {
          setError(
            e instanceof Error
              ? e.message
              : 'No se pudo cargar el torneo.'
          );
        }
      })
      .finally(() => {
        if (activo) setOcupado(false);
      });

    return () => {
      activo = false;
    };
  }, [
    repository,
    listo,
    puedeOrganizar,
    userId,
    id,
    intento,
  ]);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/gestion-torneos' as Href);
    }
  }

  async function guardar(
    datos: DatosFormularioTorneo
  ) {
    if (!torneo || !listo || !puedeOrganizar) {
      throw new Error(
        'No puedes modificar este torneo.'
      );
    }

    await repository.editarTorneo(
      torneo.id,
      datos
    );

    Alert.alert(
      'Cambios guardados',
      'La información del torneo se actualizó correctamente.',
      [
        {
          text: 'Continuar',
          onPress: volver,
        },
      ],
      { cancelable: false }
    );
  }

  if (cargando || (listo && ocupado)) {
    return (
      <SafeAreaView style={s.page}>
        <ActivityIndicator
          size="large"
          color="#A3E635"
        />
      </SafeAreaView>
    );
  }

  if (!listo || !puedeOrganizar || !torneo) {
    return (
      <SafeAreaView style={s.page}>
        <View style={[s.content, { gap: 16 }]}>
          <Text style={s.title}>
            Editar torneo
          </Text>

          <Text style={{ color: '#F87171' }}>
            {errorSesion ||
              error ||
              'No tienes acceso a este torneo.'}
          </Text>

          {listo && puedeOrganizar && id && (
            <PrimaryButton
              label="Reintentar"
              variant="secondary"
              onPress={() =>
                setIntento((v) => v + 1)
              }
            />
          )}

          <PrimaryButton
            label="Volver"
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
        contentContainerStyle={[
          s.content,
          { gap: 18, paddingBottom: 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.eyebrow}>
          PELOTAYA · EDITAR BORRADOR
        </Text>

        <Text style={s.title}>
          Editar torneo
        </Text>

        <Text style={s.subtitle}>
          Actualiza la configuración de {torneo.nombre}
          antes de publicarlo.
        </Text>

        <TorneoForm
          key={torneo.id}
          inicial={torneo}
          textoBoton="Guardar cambios"
          onGuardar={guardar}
          onCancelar={volver}
        />
      </ScrollView>
    </SafeAreaView>
  );
}