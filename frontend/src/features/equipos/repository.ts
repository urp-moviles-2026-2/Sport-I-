import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useSesion } from '@/context/SesionContext';

import {
  crearMockEquiposRepository,
} from './mockRepository';

import {
  registrarUsuarioLocal,
} from '../shared/localDatabase';

export function useEquiposRepository() {
  const { usuario, estado, perfil } = useSesion();

  const userId = usuario?.id ?? null;
  const nombre = perfil?.nombre ?? usuario?.nombre ?? '';

  const [perfilPreparado, setPerfilPreparado] =
    useState<string | null>(null);

  const [errorPerfil, setErrorPerfil] = useState<{
    clave: string;
    mensaje: string;
  } | null>(null);

  const clavePerfil = JSON.stringify([userId, nombre]);

  const repository = useMemo(
    () => crearMockEquiposRepository(() => userId),
    [userId]
  );

  useEffect(() => {
    let activo = true;

    if (!userId) {
      setPerfilPreparado(null);
      setErrorPerfil(null);
      return;
    }

    setPerfilPreparado(null);
    setErrorPerfil(null);

    registrarUsuarioLocal({
      id: userId,
      nombre,
      avatarUrl: null,
    })
      .then(() => {
        if (activo) {
          setPerfilPreparado(clavePerfil);
        }
      })
      .catch((error: unknown) => {
        if (activo) {
          setErrorPerfil({
            clave: clavePerfil,
            mensaje:
              error instanceof Error
                ? error.message
                : 'No se pudo preparar el perfil local.',
          });
        }
      });

    return () => {
      activo = false;
    };
  }, [userId, nombre, clavePerfil]);

  const listo =
    estado === 'conSesion' &&
    userId !== null &&
    perfilPreparado === clavePerfil;

  const error =
    errorPerfil?.clave === clavePerfil
      ? errorPerfil.mensaje
      : null;

  return {
    repository,
    usuario,
    userId,
    listo,
    cargando:
      estado === 'cargando' ||
      (userId !== null && !listo && !error),
    error,
  };
}