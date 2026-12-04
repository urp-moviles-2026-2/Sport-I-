
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { useSesion } from '@/context/SesionContext';
import { PrimaryButton } from '@/components/sport';

import {
  obtenerSolicitud,
  solicitarOrganizador,
  type SolicitudOrganizador,
} from '@/services/usuarios';

export default function SolicitarOrganizadorScreen() {
  const {
    usuario,
    puedeOrganizar,
    refrescarPerfil,
  } = useSesion();

  const [organizacion, setOrganizacion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [descripcion, setDescripcion] = useState('');

  const [solicitud, setSolicitud] =
    useState<SolicitudOrganizador | null>(null);

  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const userId = usuario?.id;

  useEffect(() => {
    if (!userId) {
      setCargando(false);
      return;
    }

    let activo = true;

    obtenerSolicitud(userId)
      .then(data => {
        if (activo) setSolicitud(data);
      })
      .catch(() => {
        if (activo) {
          setError('No se pudo consultar tu solicitud.');
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [userId]);

  const enviarSolicitud = async () => {
    if (!userId || enviando || puedeOrganizar) return;

    setError('');

    if (
      !organizacion.trim() ||
      !telefono.trim() ||
      !descripcion.trim()
    ) {
      setError('Completa todos los campos.');
      return;
    }

    if (!/^\d{9}$/.test(telefono.trim())) {
      setError('Ingresa un telefono de 9 digitos.');
      return;
    }

    setEnviando(true);

    try {
      await solicitarOrganizador(
        userId,
        organizacion,
        telefono,
        descripcion
      );

      const nuevaSolicitud =
        await obtenerSolicitud(userId);

      setSolicitud(nuevaSolicitud);
    } catch (e) {
      console.warn('Error de solicitud:', e);
      setError('No se pudo enviar la solicitud.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>
        Conviertete en organizador
      </Text>

      <Text style={styles.subtitle}>
        Organiza torneos y conecta con la comunidad
        deportiva de PelotaYa.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Beneficios
        </Text>

        <Text style={styles.description}>
          • Publica torneos oficiales
        </Text>
        <Text style={styles.description}>
          • Gestiona equipos e inscripciones
        </Text>
        <Text style={styles.description}>
          • Genera llaves automaticamente
        </Text>
        <Text style={styles.description}>
          • Consulta estadisticas deportivas
        </Text>
      </View>

      {cargando ? (
        <ActivityIndicator color="#BEF829" />
      ) : puedeOrganizar ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Organizador autorizado
          </Text>

          <Text style={styles.description}>
            Ya puedes cambiar al perfil de organizador.
          </Text>
        </View>
      ) : solicitud?.estado === 'pendiente' ||
        solicitud?.estado === 'aprobada' ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Estado: {solicitud.estado}
          </Text>

          <Text style={styles.description}>
            Organizacion: {solicitud.nombre_organizacion}
          </Text>

          <PrimaryButton
            label="Actualizar estado"
            onPress={async () => {
              if (!userId) return;

              try {
                setError('');
                setSolicitud(
                  await obtenerSolicitud(userId)
                );
                await refrescarPerfil();
              } catch {
                setError('No se pudo actualizar.');
              }
            }}
          />
        </View>
      ) : (
        <>
          <Text style={styles.label}>
            Nombre de la organizacion
          </Text>

          <TextInput
            style={styles.input}
            value={organizacion}
            onChangeText={setOrganizacion}
            placeholder="Ej. Copa Lima"
            placeholderTextColor="#89928B"
            maxLength={100}
          />

          <Text style={styles.label}>
            Telefono de contacto
          </Text>

          <TextInput
            style={styles.input}
            value={telefono}
            onChangeText={setTelefono}
            keyboardType="phone-pad"
            placeholder="987654321"
            placeholderTextColor="#89928B"
            maxLength={9}
          />

          <Text style={styles.label}>
            Describe tu organizacion
          </Text>

          <TextInput
            style={[styles.input, styles.multiline]}
            value={descripcion}
            onChangeText={setDescripcion}
            multiline
            maxLength={500}
            placeholder="Que torneos deseas organizar?"
            placeholderTextColor="#89928B"
          />

          <PrimaryButton
            label={
              enviando
                ? 'Enviando...'
                : 'Enviar solicitud'
            }
            disabled={enviando}
            onPress={enviarSolicitud}
          />
        </>
      )}

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1115',
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#BEF829',
  },
  subtitle: {
    fontSize: 15,
    color: '#BAC4BB',
    lineHeight: 22,
  },
  card: {
    backgroundColor: '#1C2520',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  cardTitle: {
    color: '#BEF829',
    fontSize: 18,
    fontWeight: 'bold',
  },
  description: {
    color: '#E5E7EB',
    fontSize: 14,
    lineHeight: 22,
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#1C2025',
    color: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374137',
    padding: 14,
    fontSize: 15,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  error: {
    color: '#F87171',
    fontSize: 14,
  },
});
