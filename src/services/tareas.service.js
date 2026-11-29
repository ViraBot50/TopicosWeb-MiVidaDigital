import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { conFechaActualizacion, escaparLike, sinUndefined } from '../utils/db.js';
import { hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from './perfil.service.js';
import { asegurarDocumento } from './vinculos.service.js';

const COLUMNAS =
  'id,titulo,descripcion,prioridad,estado,fecha_limite,fecha_completada,documento_id,created_at,updated_at';
const ESTADOS_ABIERTOS = ['pendiente', 'en_progreso'];

// ---------- Auxiliares ----------

// Consulta aparte (no embed): tareas tiene dos FK compuestas y el embed podría ser ambiguo.
async function cargarDocumentos(userId, tareas) {
  const ids = [...new Set(tareas.map((t) => t.documento_id).filter(Boolean))];
  const mapa = new Map();
  if (!ids.length) return mapa;

  const { data, error } = await supabase
    .from('documentos').select('id,nombre').eq('user_id', userId).in('id', ids);
  if (error) throw Errores.baseDatos(error);

  data.forEach((d) => mapa.set(d.id, d));
  return mapa;
}

function presentar(tarea, documentos, hoy) {
  return {
    ...tarea,
    documento: documentos.get(tarea.documento_id) ?? null,
    atrasada:
      ESTADOS_ABIERTOS.includes(tarea.estado) && !!tarea.fecha_limite && tarea.fecha_limite < hoy,
  };
}

// fecha_completada acompaña al estado: se fija al completar y se borra al salir de "completada".
const camposDeEstado = (estado) => ({
  estado,
  fecha_completada: estado === 'completada' ? new Date().toISOString() : null,
});

async function buscarTarea(userId, id) {
  const { data, error } = await supabase
    .from('tareas').select(COLUMNAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Tarea no encontrada.');
  return data;
}

// ---------- Consultas ----------

export async function obtenerTarea(userId, id) {
  const tarea = await buscarTarea(userId, id);
  const [documentos, zona] = await Promise.all([
    cargarDocumentos(userId, [tarea]),
    obtenerZonaHoraria(userId),
  ]);
  return presentar(tarea, documentos, hoyEnZona(zona));
}

export async function listarTareas(userId, filtros) {
  const { q, estado, prioridad, documento_id, atrasadas, vence_antes, vence_despues, orden, limit, offset } =
    filtros;
  const hoy = hoyEnZona(await obtenerZonaHoraria(userId));

  let consulta = supabase.from('tareas').select(COLUMNAS, { count: 'exact' }).eq('user_id', userId);

  if (q) consulta = consulta.ilike('titulo', `%${escaparLike(q)}%`);
  if (estado) consulta = consulta.eq('estado', estado);
  if (prioridad) consulta = consulta.eq('prioridad', prioridad);
  if (documento_id) consulta = consulta.eq('documento_id', documento_id);
  if (vence_antes) consulta = consulta.lte('fecha_limite', vence_antes);
  if (vence_despues) consulta = consulta.gte('fecha_limite', vence_despues);
  if (atrasadas) consulta = consulta.in('estado', ESTADOS_ABIERTOS).lt('fecha_limite', hoy);

  if (orden === 'recientes') consulta = consulta.order('created_at', { ascending: false });
  else consulta = consulta.order('fecha_limite', { ascending: true, nullsFirst: false });
  consulta = consulta.order('id', { ascending: false });

  const { data, count, error } = await consulta.range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { tareas: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  const documentos = await cargarDocumentos(userId, data);
  return {
    tareas: data.map((t) => presentar(t, documentos, hoy)),
    paginacion: { total: count, limit, offset },
  };
}

// ---------- Escritura ----------

export async function crearTarea(userId, datos) {
  await asegurarDocumento(userId, datos.documento_id);

  const { data, error } = await supabase
    .from('tareas')
    .insert(
      sinUndefined({
        user_id: userId,
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        prioridad: datos.prioridad,
        fecha_limite: datos.fecha_limite,
        documento_id: datos.documento_id,
        ...camposDeEstado(datos.estado),
      })
    )
    .select('id')
    .single();

  if (error) throw Errores.baseDatos(error);
  return obtenerTarea(userId, data.id);
}

export async function actualizarTarea(userId, id, cambios) {
  const actual = await buscarTarea(userId, id);
  const campos = sinUndefined(cambios);

  if (campos.documento_id != null) await asegurarDocumento(userId, campos.documento_id);

  if (campos.estado !== undefined) {
    if (campos.estado === actual.estado) delete campos.estado; // sin cambio: no tocar fecha_completada
    else Object.assign(campos, camposDeEstado(campos.estado));
  }

  if (Object.keys(campos).length) {
    const { data, error } = await supabase
      .from('tareas')
      .update(conFechaActualizacion(campos))
      .eq('id', id).eq('user_id', userId)
      .select('id').maybeSingle();

    if (error) throw Errores.baseDatos(error);
    if (!data) throw Errores.noEncontrado('Tarea no encontrada.');
  }

  return obtenerTarea(userId, id);
}

export const cambiarEstado = (userId, id, estado) => actualizarTarea(userId, id, { estado });

export async function eliminarTarea(userId, id) {
  const { data, error } = await supabase
    .from('tareas').delete().eq('id', id).eq('user_id', userId).select('id');

  if (error) throw Errores.baseDatos(error);
  if (!data.length) throw Errores.noEncontrado('Tarea no encontrada.');
}