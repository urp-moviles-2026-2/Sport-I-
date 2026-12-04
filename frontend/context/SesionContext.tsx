
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  useState,
  useRef,
  type ReactNode,
} from 'react';

import * as auth from '@/services/auth';
import {
  obtenerPerfil,
  obtenerRoles,
  type Perfil,
  type Rol,
} from '@/services/usuarios';

import { limpiarDatosLocales } from '@/store/persistencia';
import { store } from '@/store';
import { reemplazarTodos } from '@/store/pichangasSlice';

type Estado = 'cargando' | 'sinSesion' | 'conSesion';

type SesionValue = {
  usuario: auth.Usuario | null;
  estado: Estado;
  estaLogueado: boolean;

  perfil: Perfil | null;
  roles: Rol[];
  rolActivo: Rol;
  puedeOrganizar: boolean;
  cargandoPerfil: boolean;
  errorPerfil: string | null;

  cambiarRol: (rol: Rol) => void;
  refrescarPerfil: () => Promise<void>;

  iniciarSesion: typeof auth.iniciarSesion;
  registrar: typeof auth.registrar;
  cerrarSesion: () => Promise<void>;
};

const SesionContext =
  createContext<SesionValue | null>(null);

export function SesionProvider({
  children,
}: {
  children: ReactNode;
}) {
  // Estados originales del LAB-06 y LAB-07
  const [usuario, setUsuario] =
    useState<auth.Usuario | null>(null);

  const [estado, setEstado] =
    useState<Estado>('cargando');

  // Nuevos estados del proyecto final
  const [perfil, setPerfil] =
    useState<Perfil | null>(null);

  const [roles, setRoles] = useState<Rol[]>([]);

  const [rolActivo, setRolActivo] =
    useState<Rol>('pelotero');

  const [cargandoPerfil, setCargandoPerfil] =
    useState(false);

  const [errorPerfil, setErrorPerfil] =
    useState<string | null>(null);

  const version = useRef(0);
  const usuarioActual = useRef<string | null>(null);

  // Conservar el observador de autenticación
  useEffect(() => {
    return auth.escucharSesion(u => {
      const nuevoId = u?.id ?? null;

      if (usuarioActual.current !== nuevoId) {
        version.current += 1;
        usuarioActual.current = nuevoId;
        setPerfil(null);
        setRoles([]);
        setRolActivo('pelotero');
        setErrorPerfil(null);
        setCargandoPerfil(!!nuevoId);
      }

      setUsuario(u);
      setEstado(u ? 'conSesion' : 'sinSesion');
    });
  }, []);

  const userId = usuario?.id;

  // Obtener perfil y permisos desde Supabase
  const refrescarPerfil = useCallback(async () => {
    if (!userId || usuarioActual.current !== userId) {
      return;
    }

    const solicitud = ++version.current;

    setCargandoPerfil(true);
    setErrorPerfil(null);

    try {
      const [datosPerfil, datosRoles] = await Promise.all([
        obtenerPerfil(userId),
        obtenerRoles(userId),
      ]);

      if (solicitud !== version.current) return;

      setPerfil(datosPerfil);
      setRoles(datosRoles);

      setRolActivo(actual =>
        datosRoles.includes(actual)
          ? actual
          : 'pelotero'
      );
    } catch (error) {
      if (solicitud !== version.current) return;

      console.warn('Error al cargar perfil', error);

      setRoles([]);
      setRolActivo('pelotero');
      setErrorPerfil('No se pudo cargar el perfil');
    } finally {
      if (solicitud === version.current) {
        setCargandoPerfil(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      void refrescarPerfil();
    }

    return () => {
      version.current += 1;
    };
  }, [userId, refrescarPerfil]);

  const puedeOrganizar = roles.includes('organizador');

  // Solo permite activar un rol autorizado
  const cambiarRol = useCallback((rol: Rol) => {
    if (roles.includes(rol)) {
      setRolActivo(rol);
    }
  }, [roles]);

  const value = useMemo<SesionValue>(() => ({
    usuario,
    estado,
    estaLogueado: estado === 'conSesion',

    perfil,
    roles,
    rolActivo,
    puedeOrganizar,
    cargandoPerfil,
    errorPerfil,
    cambiarRol,
    refrescarPerfil,

    iniciarSesion: auth.iniciarSesion,
    registrar: auth.registrar,

    cerrarSesion: async () => {
      // Mantener la limpieza original del LAB-06
      store.dispatch(reemplazarTodos([]));

      try {
        await limpiarDatosLocales();
      } finally {
        await auth.cerrarSesion();
      }
    },
  }), [
    usuario,
    estado,
    perfil,
    roles,
    rolActivo,
    puedeOrganizar,
    cargandoPerfil,
    errorPerfil,
    cambiarRol,
    refrescarPerfil,
  ]);

  return (
    <SesionContext.Provider value={value}>
      {children}
    </SesionContext.Provider>
  );
}

export function useSesion() {
  const ctx = useContext(SesionContext);

  if (!ctx) {
    throw new Error(
      'useSesion debe usarse dentro de <SesionProvider>'
    );
  }

  return ctx;
}
