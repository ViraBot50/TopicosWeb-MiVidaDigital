import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';

const COLUMNAS = 'id,recordatorio_id,titulo,mensaje,fecha_programada,fecha_enviada,dias_antes,leida_en';

// Sin worker: un aviso "se envía" cuando su hora ya pasó y el usuario consulta la app.
async function liberarVencidas(userId) {
  const ahora = new Date().toISOString();
  const { error } = await supabase
    .from('notificaciones')
    .update({ estado: 'enviada', fecha_enviada: ahora })
    .eq('user_id', userId).eq('estado', 'pendiente').eq('canal', 'app')
    .lte('fecha_programada', ahora);

  if (error) throw Errores.baseDatos(error);
}

export async function contarNoLeidas(userId) {
  await liberarVencidas(userId);

  const { count, error } = await supabase
    .from('notificaciones')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('estado', 'enviada').is('leida_en', null);

  if (error) throw Errores.baseDatos(error);
  return count ?? 0;
}

export async function listarNotificaciones(userId, { no_leidas, limit, offset }) {
  await liberarVencidas(userId);

  let consulta = supabase
    .from('notificaciones')
    .select(COLUMNAS, { count: 'exact' })
    .eq('user_id', userId).eq('estado', 'enviada');
  if (no_leidas) consulta = consulta.is('leida_en', null);

  const { data, count, error } = await consulta
    .order('fecha_programada', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { notificaciones: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  // Datos del recordatorio para que el frontend pueda enlazar (documento, fecha, tipo).
  const ids = [...new Set(data.map((n) => n.recordatorio_id).filter(Boolean))];
  const recordatorios = new Map();
  if (ids.length) {
    const { data: filas, error: errorRec } = await supabase
      .from('recordatorios').select('id,tipo,fecha_evento,documento_id')
      .eq('user_id', userId).in('id', ids);
    if (errorRec) throw Errores.baseDatos(errorRec);
    filas.forEach((r) => recordatorios.set(r.id, r));
  }

  return {
    notificaciones: data.map((n) => ({ ...n, recordatorio: recordatorios.get(n.recordatorio_id) ?? null })),
    paginacion: { total: count, limit, offset },
  };
}

export async function marcarLeida(userId, id) {
  const { data, error } = await supabase
    .from('notificaciones')
    .update({ leida_en: new Date().toISOString() })
    .eq('id', id).eq('user_id', userId).eq('estado', 'enviada').is('leida_en', null)
    .select(COLUMNAS)
    .maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (data) return data;

  // No se actualizó nada: o ya estaba leída (se devuelve tal cual) o no existe / aún no llega.
  const { data: existente, error: errorBusqueda } = await supabase
    .from('notificaciones').select(COLUMNAS)
    .eq('id', id).eq('user_id', userId).eq('estado', 'enviada').maybeSingle();

  if (errorBusqueda) throw Errores.baseDatos(errorBusqueda);
  if (!existente) throw Errores.noEncontrado('Notificación no encontrada.');
  return existente;
}

export async function marcarTodasLeidas(userId) {
  const { data, error } = await supabase
    .from('notificaciones')
    .update({ leida_en: new Date().toISOString() })
    .eq('user_id', userId).eq('estado', 'enviada').is('leida_en', null)
    .select('id');

  if (error) throw Errores.baseDatos(error);
  return data.length;
}