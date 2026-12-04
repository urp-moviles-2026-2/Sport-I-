import { useRef, useState } from 'react';
import {
  Alert,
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

import type {
  EquipoDetalle,
  InvitacionEquipo,
} from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

type ResultadoInvitacion = {
  equipo: EquipoDetalle;
  invitacion: InvitacionEquipo;
};

export default function UnirseEquipoScreen() {
  const router = useRouter();

  const {
    repository,
    usuario,
    userId,
    listo,
    cargando,
    error: errorSesion,
  } = useEquiposRepository();

  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [dorsal, setDorsal] = useState('');
  const [modoInvitado, setModoInvitado] = useState(false);

  const [resultado, setResultado] =
    useState<ResultadoInvitacion | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bloqueo = useRef(false);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as Href);
    }
  }

  async function ejecutar(
    operacion: () => Promise<void>
  ) {
    if (bloqueo.current) return;

    bloqueo.current = true;
    setOcupado(true);
    setError(null);

    try {
      await operacion();
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo completar la operación.'
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function buscarEquipo() {
    const valor = codigo.trim().toLowerCase();

    if (!/^[a-f0-9]{32}$/.test(valor)) {
      setError('Ingresa un código válido de 32 caracteres.');
      return;
    }

    await ejecutar(async () => {
      setResultado(null);

      const invitacion =
        await repository.validarInvitacion(valor);

      const equipo =
        await repository.obtenerEquipo(invitacion.teamId);

      setResultado({ invitacion, equipo });
    });
  }

  async function aceptarConCuenta() {
    if (!resultado || !userId || !listo) return;

    await ejecutar(async () => {
      await repository.aceptarInvitacion(
        resultado.invitacion.codigo,
        userId
      );

      Alert.alert(
        '¡Bienvenido al equipo!',
        `Ahora perteneces a ${resultado.equipo.nombre}.`,
        [
          {
            text: 'Ver equipo',
            onPress: () =>
              router.replace(
                `/equipos/${encodeURIComponent(
                  resultado.equipo.id
                )}` as Href
              ),
          },
        ],
        { cancelable: false }
      );
    });
  }

  async function aceptarInvitado() {
    if (!resultado || userId || cargando) return;

    const numero = Number(dorsal);

    if (nombre.trim().length < 2) {
      setError('Ingresa un nombre válido.');
      return;
    }

    if (
      !Number.isInteger(numero) ||
      numero < 1 ||
      numero > 99
    ) {
      setError('El dorsal debe estar entre 1 y 99.');
      return;
    }

    await ejecutar(async () => {
      await repository.aceptarComoInvitado(
        resultado.invitacion.codigo,
        nombre.trim(),
        numero
      );

      Alert.alert(
        '¡Invitación aceptada!',
        `Te has unido a ${resultado.equipo.nombre}.`,
        [{ text: 'Finalizar', onPress: volver }],
        { cancelable: false }
      );
    });
  }

  const capitan = resultado?.equipo.integrantes.find(
    (item) =>
      item.jugador.userId === resultado.equipo.capitanId
  );

  const yaPertenece = Boolean(
    userId &&
      resultado?.equipo.integrantes.some(
        (item) =>
          item.activo && item.jugador.userId === userId
      )
  );

  const destinatarioValido =
    !resultado?.invitacion.destinatarioId ||
    resultado.invitacion.destinatarioId === userId;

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
          disabled={ocupado}
          onPress={volver}
        />

        <Text style={s.eyebrow}>PELOTAYA · EQUIPOS</Text>

        <Text style={local.title}>Únete a un equipo</Text>

        <Text style={s.subtitle}>
          Ingresa el código compartido por el capitán.
        </Text>

        {!resultado ? (
          <View style={local.card}>
            <Text style={local.label}>
              Código de invitación
            </Text>

            <TextInput
              value={codigo}
              onChangeText={(valor) => {
                setCodigo(
                  valor.toUpperCase().replace(/[^A-F0-9]/g, '')
                );
                setError(null);
              }}
              placeholder="Pega el código de invitación"
              placeholderTextColor="#94A398"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={32}
              editable={!ocupado}
              style={local.code}
            />

            <PrimaryButton
              label={ocupado ? 'Buscando...' : 'Buscar equipo'}
              disabled={
                ocupado || cargando || codigo.length !== 32
              }
              onPress={() => void buscarEquipo()}
            />
          </View>
        ) : (
          <>
            <View style={local.teamCard}>
              <View style={local.shield}>
                <Text style={local.initials}>
                  {resultado.equipo.nombre
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>

              <Text style={local.green}>
                ✓ Invitación válida
              </Text>

              <Text style={local.teamName}>
                {resultado.equipo.nombre}
              </Text>

              <Text style={s.subtitle}>
                Fútbol {resultado.equipo.modalidad}
              </Text>

              <Text style={s.subtitle}>
                Capitán: {capitan?.jugador.nombre ?? 'No disponible'}
              </Text>

              <Text style={s.subtitle}>
                {resultado.equipo.integrantes.length ? `${resultado.equipo.integrantes.length} jugadores` : "Plantilla disponible al unirte"}
              </Text>
            </View>

            {yaPertenece ? (
              <View style={local.card}>
                <Text style={local.green}>
                  Ya perteneces a este equipo.
                </Text>

                <PrimaryButton
                  label="Ver equipo"
                  onPress={() =>
                    router.replace(
                      `/equipos/${encodeURIComponent(
                        resultado.equipo.id
                      )}` as Href
                    )
                  }
                />
              </View>
            ) : !destinatarioValido ? (
              <Text style={local.error}>
                Esta invitación pertenece a otra cuenta.
              </Text>
            ) : userId ? (
              <View style={local.card}>
                <Text style={local.label}>
                  Unirme con mi cuenta
                </Text>

                <Text style={s.subtitle}>
                  {usuario?.nombre}
                </Text>

                <Text style={local.muted}>
                  Accede a tu historial deportivo, estadísticas
                  e insignias personales.
                </Text>

                <PrimaryButton
                  label={
                    ocupado ? 'Procesando...' : 'Aceptar invitación'
                  }
                  disabled={ocupado || !listo}
                  onPress={() => void aceptarConCuenta()}
                />
              </View>
            ) : (
              <View style={local.card}>
                <Text style={local.label}>
                  Juega con tu propia cuenta
                </Text>

                <PrimaryButton
                  label="Iniciar sesión"
                  disabled={ocupado}
                  onPress={() => router.push('/login' as Href)}
                />

                <PrimaryButton
                  label="Crear cuenta"
                  variant="secondary"
                  disabled={ocupado}
                  onPress={() => router.push('/registro' as Href)}
                />

                <Text style={local.muted}>
                  Conserva tu código para ingresarlo después
                  de iniciar sesión.
                </Text>

                {!resultado.invitacion.destinatarioId && (
                  <PrimaryButton
                    label="Continuar como invitado"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() => setModoInvitado(true)}
                  />
                )}
              </View>
            )}

            {modoInvitado && !userId && (
              <View style={local.card}>
                <Text style={local.label}>
                  Datos del jugador invitado
                </Text>

                <TextInput
                  value={nombre}
                  onChangeText={setNombre}
                  placeholder="Nombre completo"
                  placeholderTextColor="#94A398"
                  maxLength={60}
                  editable={!ocupado}
                  style={local.input}
                />

                <TextInput
                  value={dorsal}
                  onChangeText={(valor) =>
                    setDorsal(valor.replace(/\D/g, ''))
                  }
                  placeholder="Dorsal"
                  placeholderTextColor="#94A398"
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!ocupado}
                  style={local.input}
                />

                <Text style={local.muted}>
                  Los invitados pueden competir, pero no
                  tendrán estadísticas personales vinculadas
                  a una cuenta.
                </Text>

                <PrimaryButton
                  label="Unirme como invitado"
                  disabled={ocupado || cargando}
                  onPress={() => void aceptarInvitado()}
                />
              </View>
            )}

            <PrimaryButton
              label="Ingresar otro código"
              variant="secondary"
              disabled={ocupado}
              onPress={() => {
                setResultado(null);
                setCodigo('');
                setError(null);
                setModoInvitado(false);
                setNombre('');
                setDorsal('');
              }}
            />
          </>
        )}

        {(error || errorSesion) && (
          <View style={local.errorBox}>
            <Text style={local.error}>
              {error || errorSesion}
            </Text>
          </View>
        )}

        <View style={local.card}>
          <Text style={local.green}>
            Invitaciones PelotaYa
          </Text>

          <Text style={local.muted}>
            Cada código tiene una duración de siete días
            y permite un único ingreso.
          </Text>

          <Text style={local.muted}>
            Los códigos se validan en Supabase. Inicia sesión para aceptar.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  card: {
    backgroundColor: '#19231B',
    borderColor: '#304032',
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  code: {
    backgroundColor: '#101510',
    color: '#A3E635',
    borderWidth: 1,
    borderColor: '#A3E635',
    borderRadius: 14,
    padding: 18,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#101510',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
  },
  teamCard: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#A3E635',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  shield: {
    width: 86,
    height: 86,
    borderRadius: 24,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#A3E635',
    fontSize: 34,
    fontWeight: '900',
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  muted: {
    color: '#94A398',
    fontSize: 13,
    lineHeight: 20,
  },
  errorBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#301D1D',
  },
  error: {
    color: '#F87171',
    lineHeight: 20,
  },
});