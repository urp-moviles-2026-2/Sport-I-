import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@pelotaya/integrante2/v1/';

/**
 * Recupera datos locales de prueba.
 * Si todavía no existen, utiliza el valor inicial.
 */
export async function leerDatos<T>(
  clave: string,
  valorInicial: T
): Promise<T> {
  const contenido = await AsyncStorage.getItem(
    `${PREFIX}${clave}`
  );

  if (contenido === null) {
    return valorInicial;
  }

  return JSON.parse(contenido) as T;
}

/**
 * Guarda datos locales de prueba.
 */
export async function guardarDatos<T>(
  clave: string,
  datos: T
): Promise<void> {
  await AsyncStorage.setItem(
    `${PREFIX}${clave}`,
    JSON.stringify(datos)
  );
}

/**
 * Elimina únicamente los datos asociados a la clave.
 */
export async function eliminarDatos(
  clave: string
): Promise<void> {
  await AsyncStorage.removeItem(
    `${PREFIX}${clave}`
  );
}

/**
 * Genera identificadores compatibles con UUID v4
 * para los datos locales de prueba.
 */
export function generarId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
    .replace(/[xy]/g, (caracter) => {
      const numero = Math.floor(Math.random() * 16);

      const valor =
        caracter === 'x'
          ? numero
          : (numero & 0x3) | 0x8;

      return valor.toString(16);
    });
}

/**
 * Obtiene la fecha actual en formato ISO.
 */
export function fechaActual(): string {
  return new Date().toISOString();
}