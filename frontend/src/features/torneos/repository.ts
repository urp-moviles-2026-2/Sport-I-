import { useEffect, useMemo, useState } from "react";

import { useSesion } from "@/context/SesionContext";

import { crearMockTorneosRepository } from "./mockRepository";

import { registrarUsuarioLocal } from "../shared/localDatabase";

export function useTorneosRepository() {
  const { usuario, estado } = useSesion();

  const userId = usuario?.id ?? null;
  const nombre = usuario?.nombre ?? "";

  // Permisos provisionales hasta integrar
  // el sistema definitivo de roles.
  const puedeOrganizar = usuario?.rol === "admin";

  const rolActivo: "organizador" | "pelotero" = puedeOrganizar
    ? "organizador"
    : "pelotero";

  const [perfilPreparado, setPerfilPreparado] = useState<string | null>(null);

  const [errorPerfil, setErrorPerfil] = useState<{
    clave: string;
    mensaje: string;
  } | null>(null);

  const clavePerfil = JSON.stringify([userId, nombre, rolActivo]);

  const repository = useMemo(
    () =>
      crearMockTorneosRepository(
        () => userId,
        () => puedeOrganizar,
      ),
    [userId, puedeOrganizar],
  );

  useEffect(() => {
    let activo = true;

    setPerfilPreparado(null);
    setErrorPerfil(null);

    if (!userId) {
      return;
    }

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
                : "No se pudo preparar el perfil local.",
          });
        }
      });

    return () => {
      activo = false;
    };
  }, [userId, nombre, clavePerfil]);

  const listo =
    estado === "conSesion" &&
    userId !== null &&
    perfilPreparado === clavePerfil;

  const error = errorPerfil?.clave === clavePerfil ? errorPerfil.mensaje : null;

  const cargando =
    estado === "cargando" || (userId !== null && !listo && !error);

  return {
    repository,
    usuario,
    userId,
    rolActivo,
    puedeOrganizar,
    listo,
    cargando,
    error,
  };
}
