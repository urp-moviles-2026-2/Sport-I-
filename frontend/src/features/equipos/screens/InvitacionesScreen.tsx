import { useEffect, useRef, useState } from 'react';

import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/sport';
import { ScreenStyles as s } from '@/theme';

import type {
  EquipoDetalle,
  InvitacionEquipo,
} from '@/contracts/pelotaya';

import { useEquiposRepository } from '../repository';

export default function InvitacionesScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    repository,
    userId,
    listo,
    error: errorSesion,
  } = useEquiposRepository();

  const [equipo, setEquipo] =
    useState<EquipoDetalle | null>(null);

  const [invitaciones, setInvitaciones] =
    useState<InvitacionEquipo[]>([]);

  const [ocupado, setOcupado] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const ejecutando = useRef(false);

  useEffect(() => {
    let activo = true;

    setEquipo(null);
    setInvitaciones([]);
    setError(null);

    if (!listo || !id) {
      return;
    }

    repository.obtenerEquipo(id)
      .then((datos) => {
        if (activo) {
          setEquipo(datos);
        }
      })
      .catch((e: unknown) => {
        if (activo) {
          setError(
            e instanceof Error
              ? e.message
              : 'No se pudo cargar el equipo.'
          );
        }
      });

    return () => {
      activo = false;
    };
  }, [repository, listo, id]);

  const esCapitan =
    equipo !== null &&
    equipo.capitanId === userId;

  async function generar() {
    if (
      ejecutando.current ||
      !esCapitan ||
      !id
    ) {
      return;
    }

    ejecutando.current = true;
    setOcupado(true);
    setError(null);

    try {
      const nueva =
        await repository.generarInvitacion(id);

      setInvitaciones((anteriores) => [
        nueva,
        ...anteriores,
      ]);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo generar la invitación.'
      );
    } finally {
      ejecutando.current = false;
      setOcupado(false);
    }
  }

  async function compartir(
    invitacion: InvitacionEquipo
  ) {
    try {
      await Share.share({
        message:
          `¡Únete a ${equipo?.nombre} en PelotaYa!\n\n` +
          `Modalidad: Fútbol ${equipo?.modalidad}\n` +
          `Código de invitación: ${invitacion.codigo}\n\n` +
          'Abre PelotaYa e ingresa el código en ' +
          'la sección Mis equipos.',
      });
    } catch {
      Alert.alert(
        'Error',
        'No se pudo compartir la invitación.'
      );
    }
  }

  function revocar(invitacionId: string) {
    Alert.alert(
      'Revocar invitación',
      'El código dejará de estar disponible.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Revocar',
          style: 'destructive',
          onPress: async () => {
            if (ejecutando.current) {
              return;
            }

            ejecutando.current = true;
            setOcupado(true);

            try {
              await repository.revocarInvitacion(
                invitacionId
              );

              setInvitaciones((anteriores) =>
                anteriores.map((item) =>
                  item.id === invitacionId
                    ? {
                        ...item,
                        estado: 'revocada',
                      }
                    : item
                )
              );
            } catch (e: unknown) {
              Alert.alert(
                'Error',
                e instanceof Error
                  ? e.message
                  : 'No se pudo revocar el código.'
              );
            } finally {
              ejecutando.current = false;
              setOcupado(false);
            }
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.content,
          local.content,
        ]}
      >
        <PrimaryButton
          label="Volver"
          variant="secondary"
          onPress={() => router.back()}
        />

        <Text style={s.eyebrow}>
          PELOTAYA · INVITACIONES
        </Text>

        <Text style={s.title}>
          Invita a tus compañeros
        </Text>

        <Text style={s.subtitle}>
          Comparte un código para incorporar
          nuevos jugadores a tu equipo.
        </Text>

        {equipo && (
          <View style={local.card}>
            <Text style={local.name}>
              {equipo.nombre}
            </Text>

            <Text style={s.subtitle}>
              Fútbol {equipo.modalidad}
            </Text>
          </View>
        )}

        {esCapitan && (
          <PrimaryButton
            label={
              ocupado
                ? 'Procesando...'
                : '+ Generar invitación'
            }
            disabled={ocupado}
            onPress={() => {
              void generar();
            }}
          />
        )}

        {equipo && !esCapitan && (
          <Text style={local.error}>
            Solo el capitán puede gestionar invitaciones.
          </Text>
        )}

        {(error || errorSesion) && (
          <Text style={local.error}>
            {error || errorSesion}
          </Text>
        )}

        <Text style={s.heading}>
          Invitaciones generadas en esta visita
        </Text>

        {invitaciones.length === 0 && (
          <View style={local.card}>
            <Text style={s.subtitle}>
              Todavía no has generado invitaciones
              en esta pantalla.
            </Text>
          </View>
        )}

        {invitaciones.map((item) => {
          const disponible =
            item.estado === 'pendiente' &&
            item.usos < item.maxUsos &&
            new Date(item.expiraEn).getTime() > Date.now();

          return (
            <View
              key={item.id}
              style={local.card}
            >
              <Text style={s.subtitle}>
                Código de invitación
              </Text>

              <Text selectable style={local.code}>
                {item.codigo}
              </Text>

              <Text style={local.name}>
                Estado: {item.estado}
              </Text>

              <Text style={s.subtitle}>
                Usos: {item.usos}/{item.maxUsos}
              </Text>

              <Text style={s.subtitle}>
                Vence: {
                  new Date(item.expiraEn)
                    .toLocaleDateString('es-PE')
                }
              </Text>

              {disponible && esCapitan && (
                <>
                  <PrimaryButton
                    label="Compartir invitación"
                    disabled={ocupado}
                    onPress={() => {
                      void compartir(item);
                    }}
                  />

                  <PrimaryButton
                    label="Revocar código"
                    variant="secondary"
                    disabled={ocupado}
                    onPress={() => revocar(item.id)}
                  />
                </>
              )}
            </View>
          );
        })}

        <View style={local.info}>
          <Text style={local.green}>
            Modo de desarrollo local
          </Text>

          <Text style={s.subtitle}>
            Los códigos funcionan actualmente
            en la base local de este dispositivo.
            La sincronización entre celulares
            requiere integrar el backend.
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
  card: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  code: {
    color: '#A3E635',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
    paddingVertical: 12,
  },
  name: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  info: {
    backgroundColor: '#19231B',
    padding: 16,
    borderRadius: 14,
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