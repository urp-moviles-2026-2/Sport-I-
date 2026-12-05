
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../components/sport';
import { FormField } from '../components/sport/FormField';
import {
  SportColors as c,
  SportSpacing as sp,
  SportRadius as r,
} from '../theme';
import { preguntar } from '../services/asistente';
import { useSesion } from '../context/SesionContext';

const BIENVENIDA = {
  id: 'bienvenida',
  rol: 'asistente',
  texto: '¡Hola! Soy el asistente IA de PelotaYa. Puedo ayudarte a gestionar tus equipos, grupos y torneos y a conocer las funciones de la app. ¿En qué te ayudo?',
};

const SUGERENCIAS = [
  '¿Qué puedo hacer en esta app?',
  '¿Cómo creo un equipo?',
  '¿Cómo creo un grupo privado?',
  '¿Cómo funciona el triangular?',
  '¿Cómo solicito ser organizador?',
  '¿Cómo voto por el MVP?',
];

export default function ChatScreen() {
  const { usuario, rolActivo } = useSesion();
  return <ChatPorRol key={`${usuario?.id ?? "anon"}-${rolActivo}`} rolActivo={rolActivo} />;
}

function ChatPorRol({ rolActivo }) {
  const [mensajes, setMensajes] = useState([BIENVENIDA]);
  const [escribiendo, setEscribiendo] = useState(false);

  const { control, watch, reset } = useForm({
    defaultValues: { pregunta: '' },
  });

  const texto = watch('pregunta');
  const lista = useRef(null);
  const ocupado = useRef(false);
  const secuencia = useRef(0);
  const router = useRouter();

  // Reiniciar la conversación.
  function nuevaConversacion() {
    if (ocupado.current) return;

    setMensajes([BIENVENIDA]);
    reset({ pregunta: '' });
    secuencia.current = 0;
  }

  // Enviar una pregunta al asistente.
  async function enviar(contenido) {
    const pregunta = contenido.trim();

    if (!pregunta || ocupado.current) return;

    ocupado.current = true;
    setEscribiendo(true);

    const id = ++secuencia.current;
    const idRespuesta = `${id}-a`;

    const historial = [
      ...mensajes,
      {
        id: `${id}-u`,
        rol: 'usuario',
        texto: pregunta,
      },
    ];

    setMensajes(historial);
    reset({ pregunta: '' });

    // LAB-07: actualizar progresivamente la respuesta.
    function actualizarRespuesta(textoParcial) {
      if (!textoParcial) return;

      setMensajes(prev => {
        const existe = prev.some(
          m => m.id === idRespuesta
        );

        if (existe) {
          return prev.map(m =>
            m.id === idRespuesta
              ? { ...m, texto: textoParcial }
              : m
          );
        }

        return [
          ...prev,
          {
            id: idRespuesta,
            rol: 'asistente',
            texto: textoParcial,
          },
        ];
      });
    }

    try {
      // Recibir la respuesta mediante Streaming.
      const respuesta = await preguntar(
        historial,
        actualizarRespuesta,
        rolActivo
      );

      // Consolidar la respuesta final.
      actualizarRespuesta(respuesta);

    } catch (error) {
      // Eliminar respuestas incompletas si ocurre un error.
      setMensajes(prev => [
        ...prev.filter(m => m.id !== idRespuesta),
        {
          id: `${id}-e`,
          rol: 'asistente',
          esError: true,
          texto: /configurar Firebase/.test(
            error?.message || ''
          )
            ? 'Falta configurar Firebase AI Logic en el archivo .env.'
            : 'No pude responder. Revisa tu conexión o la configuración de Firebase e inténtalo de nuevo.',
        },
      ]);

    } finally {
      ocupado.current = false;
      setEscribiendo(false);
    }
  }

  return (
    <SafeAreaView
      style={s.pantalla}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={s.pantalla}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Encabezado */}
        <View style={s.encabezado}>
          <PrimaryButton
            label="Volver"
            variant="secondary"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace('/')
            }
          />

          <Text style={s.marca}>
            PELOTAYA / ASISTENTE IA
          </Text>

          <Text style={s.subtitulo}>
            {rolActivo === "organizador" ? "Guía para organizadores" : "Guía para peloteros"}
          </Text>

          <PrimaryButton
            label="Nueva conversación"
            variant="secondary"
            disabled={escribiendo || mensajes.length === 1}
            onPress={nuevaConversacion}
          />
        </View>

        {/* Historial de conversación */}
        <FlatList
          ref={lista}
          data={mensajes}
          keyExtractor={m => m.id}
          contentContainerStyle={s.lista}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            lista.current?.scrollToEnd({
              animated: true,
            })
          }
          renderItem={({ item }) => {
            const mio = item.rol === 'usuario';

            return (
              <View
                style={[
                  s.burbuja,
                  mio ? s.mia : s.suya,
                  item.esError && s.error,
                ]}
              >
                <Text
                  style={[
                    s.autor,
                    mio && s.textoMio,
                  ]}
                >
                  {mio
                    ? 'Tú'
                    : item.esError
                    ? 'Aviso'
                    : 'PelotaYa IA'}
                </Text>

                <Text
                  accessibilityRole={
                    item.esError ? 'alert' : undefined
                  }
                  style={[
                    s.texto,
                    mio && s.textoMio,
                  ]}
                >
                  {item.texto}
                </Text>
              </View>
            );
          }}
          ListFooterComponent={
            <View style={s.pie}>

              {/* Indicador de generación */}
              {escribiendo && (
                <View style={s.estado}>
                  <ActivityIndicator color={c.primary} />

                  <Text
                    accessibilityLiveRegion="polite"
                    style={s.subtitulo}
                  >
                    Escribiendo...
                  </Text>
                </View>
              )}

              {/* Preguntas sugeridas */}
              {mensajes.length === 1 && (
                <View style={s.sugerencias}>
                  <Text style={s.autor}>
                    PREGUNTAS SUGERIDAS
                  </Text>

                  {(rolActivo === 'organizador' ? ['¿Qué puedo hacer como organizador?', '¿Cómo cambio de rol?', '¿Cómo genero las llaves de un torneo?'] : SUGERENCIAS).map(p => (
                    <PrimaryButton
                      key={p}
                      label={p}
                      variant="secondary"
                      disabled={escribiendo}
                      onPress={() => enviar(p)}
                    />
                  ))}
                </View>
              )}
            </View>
          }
        />

        {/* Barra de escritura */}
        <View style={s.barra}>
          <FormField
            control={control}
            name="pregunta"
            label="Tu pregunta"
            placeholder="Escribe tu pregunta"
            maxLength={500}
            multiline
          />

          <PrimaryButton
            label="Enviar"
            disabled={!texto.trim() || escribiendo}
            onPress={() => enviar(texto)}
          />

          <Text style={s.nota}>
            No compartas contraseñas ni datos privados.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: c.background,
  },
  encabezado: {
    padding: sp.lg,
    borderBottomWidth: 1,
    borderColor: c.border,
    gap: sp.sm,
  },
  marca: {
    color: c.primary,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  subtitulo: {
    color: c.muted,
    fontSize: 13,
  },
  lista: {
    padding: sp.lg,
    gap: sp.md,
    flexGrow: 1,
  },
  burbuja: {
    maxWidth: '88%',
    padding: sp.md,
    borderRadius: r.lg,
    gap: sp.xs,
  },
  mia: {
    alignSelf: 'flex-end',
    backgroundColor: c.primary,
  },
  suya: {
    alignSelf: 'flex-start',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  error: {
    borderColor: c.danger,
  },
  autor: {
    color: c.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  texto: {
    color: c.text,
    fontSize: 15,
    lineHeight: 22,
  },
  textoMio: {
    color: c.primaryText,
  },
  pie: {
    gap: sp.md,
  },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sp.sm,
  },
  sugerencias: {
    gap: sp.sm,
    marginTop: sp.md,
  },
  barra: {
    padding: sp.md,
    gap: sp.sm,
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderColor: c.border,
  },
  nota: {
    color: c.muted,
    fontSize: 11,
    textAlign: 'center',
  },
});
