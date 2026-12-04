import { supabase } from '@/lib/supabase';
import type { Notificacion } from '@/contracts/pelotaya';

type Fila = {
  id: string; user_id: string; tipo: Notificacion['tipo'] | 'comunidad';
  titulo: string; mensaje: string; referencia_id: string | null;
  leida: boolean; creado_en: string;
};
export type AvisoRemoto = Fila;
export async function listarNotificaciones(userId: string): Promise<AvisoRemoto[]> {
  const { data, error } = await supabase.from('notifications')
    .select('id,user_id,tipo,titulo,mensaje,referencia_id,leida,creado_en')
    .eq('user_id', userId).order('creado_en', { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as AvisoRemoto[];
}
export async function marcarNotificaciones(userId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await supabase.from('notifications').update({ leida: true })
    .eq('user_id', userId).eq('leida', false).in('id', ids);
  if (error) throw new Error(error.message);
}
