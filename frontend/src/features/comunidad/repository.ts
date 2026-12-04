import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { vacio, type Comunidad, type Grupo, type Jornada } from './model';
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
async function listarJornadas(): Promise<Jornada[]> {
  const {data,error} = await supabase.rpc('py_listar_jornadas');
  if (error) throw Error(error.message);
  if (!Array.isArray(data)) throw Error('Respuesta de jornadas inválida.');
  return data as Jornada[];
}
async function guardarJornada(j: Jornada, anterior?: Jornada) {
  const {error} = await supabase.rpc('py_guardar_jornada', {
    p_jornada:j, p_anterior:anterior ?? null,
  });
  if (error) throw Error(error.message);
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
    let jornadas = await listarJornadas();
    const pendientes = datos.jornadas.filter(j => !jornadas.some(r=>r.id===j.id && r.grupoId===j.grupoId));
    for (const j of pendientes) await guardarJornada(j);
    if (pendientes.length) jornadas = await listarJornadas();
    return {...datos, grupos, jornadas};
  },
  async guardar(userId, datos, anteriores) {
    await validarSesion(userId);
    for (const g of datos.grupos) {
      const previo = anteriores.grupos.find(a=>a.id===g.id);
      if (!previo || JSON.stringify(previo) !== JSON.stringify(g)) await guardarGrupo(g,previo);
    }
    for (const j of datos.jornadas) {
      const previo = anteriores.jornadas.find(a=>a.id===j.id && a.grupoId===j.grupoId);
      if (!previo || JSON.stringify(previo) !== JSON.stringify(j)) await guardarJornada(j,previo);
    }
    // Avisos continúan locales hasta su migración específica.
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
