
import { supabase } from '@/lib/supabase';

// Roles disponibles en PelotaYa
export type Rol = 'pelotero' | 'organizador';

// Informacion del perfil
export type Perfil = {
  id: string;
  nombre: string;
  avatar_url: string | null;
  creado_en: string;
};

// Solicitud para convertirse en organizador
export type SolicitudOrganizador = {
  id: string;
  user_id: string;
  nombre_organizacion: string;
  telefono: string;
  descripcion: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  creado_en: string;
};

// 1. Obtener perfil del usuario
export async function obtenerPerfil(
  userId: string
): Promise<Perfil> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;

  return data as Perfil;
}

// 2. Obtener roles autorizados
export async function obtenerRoles(
  userId: string
): Promise<Rol[]> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (error) throw error;

  return (data ?? []).map(
    fila => fila.role as Rol
  );
}

// 3. Actualizar nombre del perfil
export async function actualizarPerfil(
  userId: string,
  nombre: string
): Promise<Perfil> {
  const nombreLimpio = nombre.trim();

  if (!nombreLimpio || nombreLimpio.length > 100) {
    throw new Error('Ingresa un nombre valido');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ nombre: nombreLimpio })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;

  return data as Perfil;
}

// 4. Consultar ultima solicitud de organizador
export async function obtenerSolicitud(
  userId: string
): Promise<SolicitudOrganizador | null> {
  const { data, error } = await supabase
    .from('organizer_requests')
    .select('*')
    .eq('user_id', userId)
    .order('creado_en', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;

  return data as SolicitudOrganizador | null;
}

// 5. Solicitar permiso de organizador
export async function solicitarOrganizador(
  userId: string,
  organizacion: string,
  telefono: string,
  descripcion: string
): Promise<void> {
  const { error } = await supabase
    .from('organizer_requests')
    .insert({
      user_id: userId,
      nombre_organizacion: organizacion.trim(),
      telefono: telefono.trim(),
      descripcion: descripcion.trim(),
    });

  if (error) throw error;
}
