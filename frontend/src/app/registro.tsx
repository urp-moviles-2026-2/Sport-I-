
import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { AccessLayout,a } from '@/components/sport/AccessLayout';
import { Link } from 'expo-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { PrimaryButton } from '@/components/sport';
import { FormField } from '@/components/sport/FormField';
import {
  registroSchema,
  type RegistroFormValues,
  type RegistroFormData,
} from '@/schemas/registroSchema';
import { registrar, mensajeDeAuth } from '@/services/auth';


export default function RegistroScreen() {
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [distrito,setDistrito]=useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegistroFormValues, unknown, RegistroFormData>({
    resolver: zodResolver(registroSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      nombre: '',
      correo: '',
      clave: '',
      confirmarClave: '',
    },
  });

  async function crearCuenta(datos: RegistroFormData) {
    setError('');
    setMensaje('');

    try {
      const resultado = await registrar({
        nombre: datos.nombre,
        correo: datos.correo,
        clave: datos.clave,
        distrito,
      });

      if (resultado.requiereConfirmacion) {
        setMensaje('Revisa tu correo para confirmar tu cuenta.');
      } else {
        setMensaje('Cuenta creada correctamente.');
      }
    } catch (e) {
      setError(mensajeDeAuth(e));
    }
  }

  return (
    <AccessLayout title="Crear cuenta" subtitle="Comienza como pelotero y arma tu historial deportivo." footer={<Link href="/login" style={a.link}>¿Ya tienes cuenta? Inicia sesión</Link>}>
        <FormField<RegistroFormValues>
          control={control}
          name="nombre"
          label="Nombre"
          placeholder="Ingresa tu nombre"
          autoCapitalize="words"
        />

        <FormField<RegistroFormValues>
          control={control}
          name="correo"
          label="Correo electrónico"
          placeholder="correo@ejemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <FormField<RegistroFormValues>
          control={control}
          name="clave"
          label="Contraseña"
          placeholder="Mínimo 8 caracteres"
          secureTextEntry
          autoCapitalize="none"
        />

        <FormField<RegistroFormValues>
          control={control}
          name="confirmarClave"
          label="Confirmar contraseña"
          placeholder="Repite tu contraseña"
          secureTextEntry
          autoCapitalize="none"
        />

        <Text style={a.muted}>Distrito donde juegas (opcional)</Text>
        <TextInput value={distrito} onChangeText={setDistrito} style={a.input} placeholder="Ej. Santiago de Surco" placeholderTextColor="#A7B1A9" maxLength={80}/>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: '#D32F2F' }}>
            {error}
          </Text>
        ) : null}

        {mensaje ? (
          <Text accessibilityRole="status" style={{ color: '#237A40' }}>
            {mensaje}
          </Text>
        ) : null}

        <PrimaryButton
          label={isSubmitting ? 'Registrando...' : 'Crear cuenta'}
          onPress={handleSubmit(crearCuenta)}
          disabled={isSubmitting}
        />

    </AccessLayout>
  );
}
