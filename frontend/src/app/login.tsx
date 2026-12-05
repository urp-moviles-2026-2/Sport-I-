
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { AccessLayout, a } from '@/components/sport/AccessLayout';
import { Link } from 'expo-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { PrimaryButton } from '@/components/sport';
import { FormField } from '@/components/sport/FormField';
import { loginSchema, type LoginFormValues, type LoginFormData } from '@/schemas/loginSchema';
import { iniciarSesion, mensajeDeAuth } from '@/services/auth';


export default function LoginScreen() {
  const [error, setError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues, unknown, LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      correo: '',
      clave: '',
    },
  });

  async function entrar(datos: LoginFormData) {
    setError('');

    try {
      await iniciarSesion(datos.correo, datos.clave);
      // El contexto del Integrante 3 actualizará la navegación.
    } catch (e) {
      setError(mensajeDeAuth(e));
    }
  }

  return (
    <AccessLayout title="Iniciar sesión" subtitle="Vuelve a la cancha con tu cuenta." footer={<Link href="/registro" style={a.link}>¿Nuevo en PelotaYa? Regístrate</Link>}>
        <FormField<LoginFormValues>
          control={control}
          name="correo"
          label="Correo electrónico"
          placeholder="correo@ejemplo.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />

        <FormField<LoginFormValues>
          control={control}
          name="clave"
          label="Contraseña"
          placeholder="Ingresa tu contraseña"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="password"
        />

        <Link href="/recuperar" style={[a.link,{textAlign:'right'}]}>¿Olvidaste tu contraseña?</Link>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: '#D32F2F' }}>
            {error}
          </Text>
        ) : null}

        <PrimaryButton
          label={isSubmitting ? 'Ingresando...' : 'Entrar a PelotaYa'}
          onPress={handleSubmit(entrar)}
          disabled={isSubmitting}
        />

        <Text style={[a.muted,{textAlign:'center'}]}>o continúa con · demostración</Text>
        <View style={a.row}>{['Google','Apple'].map(provider=><Pressable key={provider} accessibilityRole="button" style={a.social} onPress={()=>Alert.alert(provider,'Acceso de demostración. El proveedor OAuth todavía no está configurado; utiliza tu correo y contraseña.')}><Text style={a.link}>{provider}</Text></Pressable>)}</View>
    </AccessLayout>
  );
}
