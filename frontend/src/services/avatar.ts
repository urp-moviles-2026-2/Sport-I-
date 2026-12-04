import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';
const bucket = 'pelotaya-avatars';
const limite = 2 * 1024 * 1024;

async function validarUsuario(userId: string) {
  const { data, error } = await supabase.auth.getUser();
  if (error || data.user?.id !== userId) throw new Error('Tu sesión no está disponible.');
}
async function guardarUrl(userId: string, url: string | null, anterior: string | null) {
  let consulta = supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
  consulta = anterior === null ? consulta.is('avatar_url', null) : consulta.eq('avatar_url', anterior);
  const { data, error } = await consulta.select('id').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('El perfil cambió. Actualiza los datos e inténtalo otra vez.');
}
async function retirarAnterior(userId: string, url: string | null) {
  if (!url) return;
  const prefijo = supabase.storage.from(bucket).getPublicUrl(`${userId}/`).data.publicUrl;
  if (!url.startsWith(prefijo)) return;
  const archivo = url.slice(prefijo.length);
  if (!/^[a-z0-9-]+\.jpg$/.test(archivo)) return;
  // Si falla la limpieza, el nuevo perfil sigue siendo válido.
  const { error } = await supabase.storage.from(bucket).remove([`${userId}/${archivo}`]);
  if (error) console.warn('No se pudo retirar la foto anterior:', error.message);
}
export async function elegirYSubirAvatar(userId: string, anterior: string | null): Promise<boolean> {
  // Abrir inmediatamente desde la interacción del usuario (también en web).
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.55, base64: true, exif: false,
  });
  if (result.canceled) return false;
  const base64 = result.assets[0]?.base64;
  if (!base64) throw new Error('No se pudo leer la imagen. Elige otra foto.');
  if (base64.length > Math.ceil(limite / 3) * 4) throw new Error('La foto supera 2 MB. Elige una imagen más pequeña.');
  const bytes = decode(base64);
  if (!bytes.byteLength || bytes.byteLength > limite) throw new Error('El tamaño de la foto no es válido.');
  const firma = new Uint8Array(bytes, 0, Math.min(3, bytes.byteLength));
  if (firma[0] !== 255 || firma[1] !== 216 || firma[2] !== 255) throw new Error('Elige una fotografía JPEG.');
  await validarUsuario(userId);
  const path = `${userId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(error.message);
  const url = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  // No borrar la subida si la confirmación de red falla: el UPDATE pudo haberse confirmado.
  await guardarUrl(userId, url, anterior);
  await retirarAnterior(userId, anterior);
  return true;
}
export async function quitarAvatar(userId: string, anterior: string) {
  await validarUsuario(userId);
  await guardarUrl(userId, null, anterior);
  await retirarAnterior(userId, anterior);
}
