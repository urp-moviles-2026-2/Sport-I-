
import { useRouter } from 'expo-router';

import {
  PrimaryButton,
  ScreenPlaceholder,
} from '@/components/sport';

import { useSesion } from '@/context/SesionContext';

import { useAppSelector } from '@/store/hooks';
import { selectAbiertas } from '@/store/pichangasSlice';

export default function PerfilScreen() {
  const router = useRouter();

  const {
    usuario,
    perfil,
    roles,
    rolActivo,
    puedeOrganizar,
    cargandoPerfil,
    errorPerfil,
    cambiarRol,
    refrescarPerfil,
    cerrarSesion,
  } = useSesion();

  const abiertas = useAppSelector(selectAbiertas);

  return (
    <ScreenPlaceholder
      title="Mi perfil"
      symbol="☻"
      message={
        cargandoPerfil
          ? 'Cargando perfil...'
          : errorPerfil
            ? errorPerfil
            : `Hola, ${perfil?.nombre ?? usuario?.nombre}.
Rol activo: ${rolActivo}.
Roles disponibles: ${roles.join(', ')}.
Pichangas abiertas: ${abiertas}.`
      }
    >
      {puedeOrganizar && !cargandoPerfil && (
        <PrimaryButton
          label={
            rolActivo === 'pelotero'
              ? 'Cambiar a organizador'
              : 'Cambiar a pelotero'
          }
          onPress={() =>
            cambiarRol(
              rolActivo === 'pelotero'
                ? 'organizador'
                : 'pelotero'
            )
          }
        />
      )}
       
{!puedeOrganizar && !cargandoPerfil && (
  <PrimaryButton
    label="Solicitar ser organizador"
    onPress={() =>
      router.push('/solicitar-organizador')
    }
  />
)}
        

      <PrimaryButton
        label="Actualizar permisos"
        disabled={cargandoPerfil}
        onPress={() => {
          void refrescarPerfil();
        }}
      />

      <PrimaryButton
        label="Asistente IA"
        onPress={() => router.push('/chat')}
      />

      <PrimaryButton
        label="Ver catálogo de componentes"
        onPress={() => router.push('/catalogo')}
      />

      <PrimaryButton
        label="Contacto y comentarios"
        onPress={() => router.push('/contacto')}
      />

      <PrimaryButton
        label="Mis actividades privadas"
        onPress={() => router.push('/mis-actividades')}
      />

      <PrimaryButton
        label="Cerrar sesión"
        onPress={() => {
          void cerrarSesion();
        }}
      />
    </ScreenPlaceholder>
  );
}
