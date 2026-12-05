import {
  ActivityIndicator,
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

    const creado = await repository.crearTorneo({
      ...datos,
      organizadorId: userId,
    });

    let publicado = false;
    let aviso = '';
    try {
      await repository.publicarTorneo(creado.id);
      publicado = true;
    } catch (e: unknown) {
      aviso = e instanceof Error ? e.message : 'No se pudo confirmar la publicación.';
    }

    // El torneo ya existe: volver al listado incluso si falla la publicación.
    // Así se evita crear otro borrador al volver a pulsar el botón.
    router.replace({
      pathname: '/gestion-torneos',
      params: {
        creadoId: creado.id,
        creadoNombre: creado.nombre,
        publicado: publicado ? 'si' : 'no',
        aviso,
      },
    });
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
          textoBoton="Crear y publicar torneo"
          onGuardar={guardar}
          onCancelar={volver}
        />
      </ScrollView>
    </SafeAreaView>
  );
}