import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { PrimaryButton } from '../components/sport';
import { FormField } from '../components/sport/FormField';
import { SportColors as c, SportSpacing as sp, SportRadius as r } from '../theme';
import { preguntar } from '../services/asistente';

const BIENVENIDA = { id: 'bienvenida', rol: 'asistente', texto: '¡Hola! Soy el asistente IA de PelotaYa. Puedo ayudarte a organizar tus pichangas y a conocer las funciones de la app. ¿En qué te ayudo?' };
const SUGERENCIAS = ['¿Qué puedo hacer en esta app?', '¿Cómo creo una pichanga?', '¿Cómo busco mis pichangas?'];

export default function ChatScreen() {
  const [mensajes, setMensajes] = useState([BIENVENIDA]);
  const [escribiendo, setEscribiendo] = useState(false);
  const { control, watch, reset } = useForm({ defaultValues: { pregunta: '' } });
  const texto = watch('pregunta');
  const lista = useRef(null);
  const ocupado = useRef(false);
  const secuencia = useRef(0);
  const router = useRouter();

  async function enviar(contenido) {
    const pregunta = contenido.trim();
    if (!pregunta || ocupado.current) return;
    ocupado.current = true;
    setEscribiendo(true);
    const id = ++secuencia.current;
    const historial = [...mensajes, { id: `${id}-u`, rol: 'usuario', texto: pregunta }];
    setMensajes(historial);
    reset({ pregunta: '' });
    try {
      const respuesta = await preguntar(historial);
      setMensajes(prev => [...prev, { id: `${id}-a`, rol: 'asistente', texto: respuesta }]);
    } catch (error) {
      console.log("ERROR COMPLETO:", error);
      console.log("CODIGO:", error?.code);
      console.log("MENSAJE:", error?.message);
      console.log("DETALLES:", error?.stack);
      setMensajes(prev => [...prev, { id: `${id}-e`, rol: 'asistente', esError: true, texto: 'No pude responder en este momento. Revisa tu conexión e inténtalo de nuevo.' }]);
    } finally {
      ocupado.current = false;
      setEscribiendo(false);
    }
  }

  return (
    <SafeAreaView style={s.pantalla} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={s.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <View style={s.encabezado}>
          <PrimaryButton label="Volver" variant="secondary" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
          <Text style={s.marca}>PELOTAYA  /  ASISTENTE IA</Text>
          <Text style={s.subtitulo}>Tu guía para organizar pichangas</Text>
        </View>
        <FlatList ref={lista} data={mensajes} keyExtractor={m => m.id} contentContainerStyle={s.lista}
          keyboardShouldPersistTaps="handled" onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const mio = item.rol === 'usuario';
            return <View style={[s.burbuja, mio ? s.mia : s.suya, item.esError && s.error]}>
              <Text style={[s.autor, mio && s.textoMio]}>{mio ? 'Tú' : item.esError ? 'Aviso' : 'PelotaYa IA'}</Text>
              <Text accessibilityRole={item.esError ? 'alert' : undefined} style={[s.texto, mio && s.textoMio]}>{item.texto}</Text>
            </View>;
          }}
          ListFooterComponent={<View style={s.pie}>
            {escribiendo && <View style={s.estado}><ActivityIndicator color={c.primary} /><Text accessibilityLiveRegion="polite" style={s.subtitulo}>Escribiendo...</Text></View>}
            {mensajes.length === 1 && <View style={s.sugerencias}>
              <Text style={s.autor}>PREGUNTAS SUGERIDAS</Text>
              {SUGERENCIAS.map(p => <PrimaryButton key={p} label={p} variant="secondary" disabled={escribiendo} onPress={() => enviar(p)} />)}
            </View>}
          </View>}
        />
        <View style={s.barra}>
          <FormField control={control} name="pregunta" label="Tu pregunta" placeholder="Escribe tu pregunta" maxLength={500} multiline />
          <PrimaryButton label="Enviar" disabled={!texto.trim() || escribiendo} onPress={() => enviar(texto)} />
          <Text style={s.nota}>No compartas contraseñas ni datos privados.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: c.background },
  encabezado: { padding: sp.lg, borderBottomWidth: 1, borderColor: c.border },
  marca: { color: c.primary, fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  subtitulo: { color: c.muted, fontSize: 13 },
  lista: { padding: sp.lg, gap: sp.md, flexGrow: 1 },
  burbuja: { maxWidth: '88%', padding: sp.md, borderRadius: r.lg, gap: sp.xs },
  mia: { alignSelf: 'flex-end', backgroundColor: c.primary },
  suya: { alignSelf: 'flex-start', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  error: { borderColor: c.danger },
  autor: { color: c.primary, fontSize: 12, fontWeight: '700' },
  texto: { color: c.text, fontSize: 15, lineHeight: 22 },
  textoMio: { color: c.primaryText },
  pie: { gap: sp.md },
  estado: { flexDirection: 'row', alignItems: 'center', gap: sp.sm },
  sugerencias: { gap: sp.sm, marginTop: sp.md },
  barra: { padding: sp.md, gap: sp.sm, backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.border },
  nota: { color: c.muted, fontSize: 11, textAlign: 'center' },
});
