import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  View,
} from 'react-native';

import {
  useRouter,
  type Href,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import TorneoForm, {
  type DatosFormularioTorneo,
} from '../components/TorneoForm';

import { useTorneosRepository } from '../repository';

export default function CrearTorneoScreen() {
  const router = useRouter();

  const {
    repository,
    userId,
    listo,
    cargando,
    puedeOrganizar,
    error,
  } = useTorneosRepository();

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
    if (!listo || !userId || !puedeOrganizar) {
      throw new Error(
        'No tienes permisos para crear torneos.'
      );
    }

    await repository.crearTorneo({
      ...datos,
      organizadorId: userId,
    });

    Alert.alert(
      'Torneo creado',
      'Tu torneo se guardó como borrador. Podrás editarlo o publicarlo desde Mis torneos.',
      [
        {
          text: 'Continuar',
          onPress: volver,
        },
      ],
      { cancelable: false }
    );
  }

  if (cargando) {
    return (
      <SafeAreaView style={s.page}>
        <ActivityIndicator
          size="large"
          color="#A3E635"
        />
      </SafeAreaView>
    );
  }

  if (!listo || !puedeOrganizar) {
    return (
      <SafeAreaView style={s.page}>
        <View style={s.content}>
          <Text style={s.title}>
            Acceso restringido
          </Text>

          <Text style={s.subtitle}>
            {error ??
              'Solo los organizadores autorizados pueden crear torneos.'}
          </Text>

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
          PELOTAYA · ORGANIZADOR
        </Text>

        <Text style={s.title}>
          Crear torneo
        </Text>

        <Text style={s.subtitle}>
          Configura tu competición y comienza
          a reunir a los mejores equipos.
        </Text>

        <TorneoForm
          textoBoton="Guardar como borrador"
          onGuardar={guardar}
          onCancelar={volver}
        />
      </ScrollView>
    </SafeAreaView>
  );
}