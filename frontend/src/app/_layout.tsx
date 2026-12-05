import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
} from 'expo-router';

import * as SplashScreen from 'expo-splash-screen';

import {
  ActivityIndicator,
  View,
  useColorScheme,
} from 'react-native';

import { Provider } from 'react-redux';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { SesionProvider, useSesion } from '@/context/SesionContext';
import { store } from '@/store';
import { StoreGate } from '@/components/StoreGate';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { estaLogueado, estado } = useSesion();

  if (estado === 'cargando') {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#0D1115',
        }}
      >
        <ActivityIndicator
          size="large"
          color="#B9EF42"
        />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerTransparent: false,
        headerStyle: {
          backgroundColor: '#0D1115',
        },
        headerTintColor: '#B9EF42',
        headerTitleStyle: {
          fontWeight: 'bold',
          color: '#F0F4ED',
        },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: {
          backgroundColor: '#0D1115',
        },
      }}
    >
      <Stack.Protected guard={estaLogueado}>

        <Stack.Screen
          name="(tabs)"
          options={{
            title: 'Inicio',
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="solicitar-organizador"
          options={{
            title: 'Ser organizador',
            headerShown: true,
          }}
        />

        {/* EQUIPOS */}

        <Stack.Screen
          name="equipos/index"
          options={{
            title: 'Mis equipos',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/[id]"
          options={{
            title: 'Detalle del equipo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/agregar-jugador"
          options={{
            title: 'Agregar jugador',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/capitania"
          options={{
            title: 'Capitanía',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/crear"
          options={{
            title: 'Crear equipo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/editar"
          options={{
            title: 'Editar equipo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/invitaciones"
          options={{
            title: 'Invitaciones',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="equipos/unirse"
          options={{
            title: 'Unirse a un equipo',
            headerShown: true,
          }}
        />

        <Stack.Screen name="zona" options={{title:"Zona de juego",headerShown:true}} />
        <Stack.Screen name="cercanos" options={{title:"Cerca de ti",headerShown:true}} />
        <Stack.Screen name="mis-inscripciones" options={{title:'Mis inscripciones',headerShown:true}} />

        {/* EXPLORAR TORNEOS */}

        <Stack.Screen
          name="explorar-torneos/index"
          options={{
            title: 'Explorar torneos',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="explorar-torneos/[id]"
          options={{
            title: 'Detalle del torneo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="explorar-torneos/inscribir"
          options={{
            title: 'Inscribir equipo',
            headerShown: true,
          }}
        />

        {/* GESTIÓN DE TORNEOS */}

        <Stack.Screen
          name="gestion-torneos/index"
          options={{
            title: 'Gestionar torneos',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="gestion-torneos/confirmados"
          options={{
            title: 'Equipos confirmados',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="gestion-torneos/crear"
          options={{
            title: 'Crear torneo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="gestion-torneos/editar"
          options={{
            title: 'Editar torneo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="gestion-torneos/inscripciones"
          options={{
            title: 'Inscripciones',
            headerShown: true,
          }}
        />

        {/* COMPETICIÓN */}

        <Stack.Screen
          name="competicion/index"
          options={{
            title: 'Competición',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="competicion/campeon"
          options={{
            title: 'Campeón del torneo',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="competicion/estadisticas"
          options={{
            title: 'Estadísticas',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="competicion/insignias"
          options={{
            title: 'Insignias',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="competicion/rankings"
          options={{
            title: 'Rankings',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="competicion/rendimiento"
          options={{
            title: 'Mi rendimiento',
            headerShown: true,
          }}
        />

        {/* COMUNIDAD Y SERVICIOS */}

        <Stack.Screen
          name="contacto"
          options={{
            title: 'Contacto',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="retos"
          options={{
            title: 'Retos',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="comunidad"
          options={{
            title: 'Mis grupos',
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="chat"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="crear"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Crear pichanga',
          }}
        />

        <Stack.Screen
          name="subir-resultado"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Subir resultado',
          }}
        />

        <Stack.Screen
          name="notificaciones"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Notificaciones',
          }}
        />

        <Stack.Screen
          name="buscar-cancha"
          options={{
            headerShown: true,
            title: 'Buscar cancha',
          }}
        />

        <Stack.Screen
          name="refuerzos"
          options={{
            headerShown: true,
            title: 'Bolsa de refuerzos',
          }}
        />

        <Stack.Screen
          name="pichanga/[id]"
          options={{
            headerShown: true,
            title: 'Pichanga',
          }}
        />

        <Stack.Screen
          name="mis-actividades"
          options={{
            headerShown: true,
            title: 'Mis actividades privadas',
          }}
        />

      </Stack.Protected>

      <Stack.Protected guard={!estaLogueado}>
        <Stack.Screen name="bienvenida" />
        <Stack.Screen name="login" />
        <Stack.Screen name="recuperar" />
        <Stack.Screen name="registro" />
      </Stack.Protected>

    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <Provider store={store}>
      <SesionProvider>
        <ThemeProvider
          value={
            colorScheme === 'dark'
              ? DarkTheme
              : DefaultTheme
          }
        >
          <AnimatedSplashOverlay />

          <StoreGate>
            <RootNavigator />
          </StoreGate>

        </ThemeProvider>
      </SesionProvider>
    </Provider>
  );
}