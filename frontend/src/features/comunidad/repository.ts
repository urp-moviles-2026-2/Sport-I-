import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { vacio, type Comunidad, type Grupo } from './model';
export interface ComunidadRepository {
  cargar(userId: string): Promise<Comunidad>;
  guardar(userId: string, datos: Comunidad, anteriores: Comunidad): Promise<void>;
}
const clave = (userId: string) => `pelotaya/comunidad/v1/${userId}`;
async function local(userId: string): Promise<Comunidad> {
  const raw = await AsyncStorage.getItem(clave(userId));
  if (!raw) return vacio();
  const datos = JSON.parse(raw) as Comunidad;
  if (!Array.isArray(datos.grupos) || !Array.isArray(datos.jornadas) || !Array.isArray(datos.avisos)) throw Error('Datos locales inválidos.');
  return datos;
}
async function validarSesion(userId: string) {
  const {data,error} = await supabase.auth.getUser();
  if (error || data.user?.id !== userId) throw Error('No se pudo validar la sesión. Revisa tu conexión.');
}
async function listar(): Promise<Grupo[]> {
  const {data,error} = await supabase.rpc('py_listar_grupos');
  if (error) throw Error(error.message);
  if (!Array.isArray(data)) throw Error('Respuesta de grupos inválida.');
  return data as Grupo[];
}
async function guardarGrupo(g: Grupo, anterior?: Grupo) {
  const {error} = await supabase.rpc('py_guardar_grupo', {
    p_key:g.id, p_nombre:g.nombre, p_jugadores:g.jugadores,
    p_anteriores:anterior?.jugadores ?? null,
  });
  if(error) throw Error(error.message);
}
export const comunidadRepository: ComunidadRepository = {
  async cargar(userId) {
    await validarSesion(userId);
    const datos = await local(userId);
    let grupos = await listar();
    // Importar una sola vez las claves locales ausentes; nunca sobrescribir un grupo remoto.
    const faltantes = datos.grupos.filter(g => !grupos.some(r=>r.id===g.id));
    for (const g of faltantes) await guardarGrupo(g);
    if (faltantes.length) grupos = await listar();
    return {...datos, grupos};
  },
  async guardar(userId, datos, anteriores) {
    await validarSesion(userId);
    for (const g of datos.grupos) {
      const previo = anteriores.grupos.find(a=>a.id===g.id);
      if (!previo || JSON.stringify(previo) !== JSON.stringify(g)) await guardarGrupo(g,previo);
    }
    // Jornadas, goles, votos y avisos continúan locales hasta su migración específica.
    await AsyncStorage.setItem(clave(userId), JSON.stringify(datos));
  },
};
let cola: Promise<unknown> = Promise.resolve();
export function modificarComunidad(userId: string, fn: (datos: Comunidad) => Comunidad): Promise<Comunidad> {
  const tarea = cola.then(async () => {
    const anteriores = await comunidadRepository.cargar(userId);
    const datos = fn(anteriores);
    await comunidadRepository.guardar(userId, datos, anteriores);
    return datos;
  });
  cola = tarea.catch(() => undefined);
  return tarea;
}
