import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { calcularAvisos, mensajeAviso } from '../utils/avisos.js';
import { DIAS_AVISO_DEFECTO } from '../utils/constantes.js';
import { conFechaActualizacion, sinUndefined } from '../utils/db.js';
import { hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from './perfil.service.js';

const COLUMNAS =
  'id,titulo,descripcion,tipo,fecha_evento,dias_anticipacion,activo,documento_id,created_at,updated_at';
const CAMPOS_EDITABLES_AUTOMATICO = ['activo', 'dias_anticipacion'];

// ---------- Auxiliares ----------

const normalizarDias = (dias) => [...new Set(dias)].sort((a, b) => b - a);

function validarFechaFutura(fechaEvento, zona) {
  if (fechaEvento < hoyEnZona(zona)) {
    throw Errores.validacion('La fecha del recordatorio no puede ser anterior a hoy.', [
      { campo: 'fecha_evento', mensaje: 'Elige hoy o una fecha futura.' },
    ]);
  }
}

async function asegurarDocumento(userId, documentoId) {
  if (documentoId == null) return;

  const { data, error } = await supabase
    .from('documentos').select('id').eq('id', documentoId).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.validacion('El documento indicado no existe.');
}

async function buscarRecordatorio(userId, id) {
  const { data, error } = await supabase
    .from('recordatorios').select(COLUMNAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Recordatorio no encontrado.');
  return data;
}

// Regenera los avisos: borra los pendientes y crea los que correspondan desde ahora.
// Los ya enviados se conservan como historial. Se reutilizará desde documentos (Paso 4).
export async function sincronizarNotificaciones(userId, recordatorio, zona) {
  const { error: errorBorrado } = await supabase
    .from('notificaciones').delete()
    .eq('recordatorio_id', recordatorio.id).eq('user_id', userId).eq('estado', 'pendiente');
  if (errorBorrado) throw Errores.baseDatos(errorBorrado);

  if (!recordatorio.activo) return;

  const avisos = calcularAvisos({
    fechaEvento: recordatorio.fecha_evento,
    diasAnticipacion: recordatorio.dias_anticipacion,
    zona,
  });
  if (!avisos.length) return;

  const filas = avisos.map((aviso) => ({
    user_id: userId,
    recordatorio_id: recordatorio.id,
    titulo: recordatorio.titulo,
    mensaje: mensajeAviso(aviso.dias_antes, recordatorio.fecha_evento),
    fecha_programada: aviso.fecha_programada,
    dias_antes: aviso.dias_antes,
    canal: 'app',
    estado: 'pendiente',
  }));

  const { error } = await supabase
    .from('notificaciones')
    .upsert(filas, { onConflict: 'recordatorio_id,fecha_programada', ignoreDuplicates: true });
  if (error) throw Errores.baseDatos(error);
}

// ---------- Consultas ----------

export async function obtenerRecordatorio(userId, id) {
  const recordatorio = await buscarRecordatorio(userId, id);

  const { data: avisos, error } = await supabase
    .from('notificaciones')
    .select('id,fecha_programada,dias_antes,estado,leida_en')
    .eq('recordatorio_id', id).eq('user_id', userId)
    .order('fecha_programada');
  if (error) throw Errores.baseDatos(error);

  return { ...recordatorio, avisos };
}

export async function listarRecordatorios(userId, filtros) {
  const { desde, hasta, tipo, activo, documento_id, limit, offset } = filtros;

  let consulta = supabase.from('recordatorios').select(COLUMNAS, { count: 'exact' }).eq('user_id', userId);

  if (desde) consulta = consulta.gte('fecha_evento', desde);
  if (hasta) consulta = consulta.lte('fecha_evento', hasta);
  if (tipo) consulta = consulta.eq('tipo', tipo);
  if (activo !== undefined) consulta = consulta.eq('activo', activo);
  if (documento_id) consulta = consulta.eq('documento_id', documento_id);

  const { data, count, error } = await consulta
    .order('fecha_evento', { ascending: true })
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { recordatorios: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  return { recordatorios: data, paginacion: { total: count, limit, offset } };
}

// ---------- Escritura ----------

export async function crearRecordatorio(userId, datos) {
  const zona = await obtenerZonaHoraria(userId);
  validarFechaFutura(datos.fecha_evento, zona);
  await asegurarDocumento(userId, datos.documento_id);

  const { data, error } = await supabase
    .from('recordatorios')
    .insert(
      sinUndefined({
        user_id: userId,
        tipo: datos.tipo,
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        fecha_evento: datos.fecha_evento,
        dias_anticipacion: normalizarDias(datos.dias_anticipacion ?? DIAS_AVISO_DEFECTO),
        documento_id: datos.documento_id,
      })
    )
    .select(COLUMNAS)
    .single();
  if (error) throw Errores.baseDatos(error);

  try {
    await sincronizarNotificaciones(userId, data, zona);
  } catch (errorSync) {
    // No dejar un recordatorio sin sus avisos.
    await supabase.from('recordatorios').delete().eq('id', data.id).eq('user_id', userId);
    throw errorSync;
  }

  return obtenerRecordatorio(userId, data.id);
}

export async function actualizarRecordatorio(userId, id, cambios) {
  const actual = await buscarRecordatorio(userId, id);
  const campos = sinUndefined(cambios);

  if (
    actual.tipo === 'vencimiento_documento' &&
    Object.keys(campos).some((campo) => !CAMPOS_EDITABLES_AUTOMATICO.includes(campo))
  ) {
    throw Errores.conflicto(
      'Este recordatorio sigue la fecha de su documento. Solo puedes activarlo, desactivarlo o cambiar los días de aviso.'
    );
  }

  const zona = await obtenerZonaHoraria(userId);
  if (campos.fecha_evento) validarFechaFutura(campos.fecha_evento, zona);
  if (campos.documento_id != null) await asegurarDocumento(userId, campos.documento_id);
  if (campos.dias_anticipacion) campos.dias_anticipacion = normalizarDias(campos.dias_anticipacion);

  const { data, error } = await supabase
    .from('recordatorios')
    .update(conFechaActualizacion(campos))
    .eq('id', id).eq('user_id', userId)
    .select(COLUMNAS)
    .maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Recordatorio no encontrado.');

  await sincronizarNotificaciones(userId, data, zona);
  return obtenerRecordatorio(userId, id);
}

export async function eliminarRecordatorio(userId, id) {
  const actual = await buscarRecordatorio(userId, id);

  if (actual.tipo === 'vencimiento_documento') {
    throw Errores.conflicto('Este recordatorio se elimina junto con su documento. Puedes desactivarlo.');
  }

  // Las notificaciones se borran solas (FK con ON DELETE CASCADE).
  const { error } = await supabase.from('recordatorios').delete().eq('id', id).eq('user_id', userId);
  if (error) throw Errores.baseDatos(error);
}

// ---------- Recordatorio automático de vencimiento (lo usa documentos.service) ----------

const tituloVencimiento = (nombre) => `Vence: ${nombre}`.slice(0, 150);

export async function idRecordatorioAutomatico(userId, documentoId) {
  const { data, error } = await supabase
    .from('recordatorios').select('id')
    .eq('user_id', userId).eq('documento_id', documentoId).eq('tipo', 'vencimiento_documento')
    .maybeSingle();

  if (error) throw Errores.baseDatos(error);
  return data?.id ?? null;
}

// Las notificaciones se borran solas (FK con ON DELETE CASCADE).
export async function borrarRecordatorioPorId(userId, id) {
  const { error } = await supabase.from('recordatorios').delete().eq('id', id).eq('user_id', userId);
  if (error) throw Errores.baseDatos(error);
}

// Crea, actualiza o quita el recordatorio de vencimiento según la fecha del documento.
// Si el usuario ya ajustó los días de aviso o lo desactivó, eso se conserva.
export async function sincronizarRecordatorioVencimiento(userId, documento) {
  const { data: existente, error } = await supabase
    .from('recordatorios').select(COLUMNAS)
    .eq('user_id', userId).eq('documento_id', documento.id).eq('tipo', 'vencimiento_documento')
    .maybeSingle();
  if (error) throw Errores.baseDatos(error);

  if (!documento.fecha_vencimiento) {
    if (existente) await borrarRecordatorioPorId(userId, existente.id);
    return;
  }

  const titulo = tituloVencimiento(documento.nombre);
  let recordatorio;

  if (!existente) {
    const { data, error: errorCreacion } = await supabase
      .from('recordatorios')
      .insert({
        user_id: userId,
        documento_id: documento.id,
        tipo: 'vencimiento_documento',
        titulo,
        fecha_evento: documento.fecha_vencimiento,
        dias_anticipacion: normalizarDias(DIAS_AVISO_DEFECTO),
      })
      .select(COLUMNAS)
      .single();
    if (errorCreacion) throw Errores.baseDatos(errorCreacion);
    recordatorio = data;
  } else if (existente.titulo !== titulo || existente.fecha_evento !== documento.fecha_vencimiento) {
    const { data, error: errorEdicion } = await supabase
      .from('recordatorios')
      .update(conFechaActualizacion({ titulo, fecha_evento: documento.fecha_vencimiento }))
      .eq('id', existente.id).eq('user_id', userId)
      .select(COLUMNAS)
      .single();
    if (errorEdicion) throw Errores.baseDatos(errorEdicion);
    recordatorio = data;
  } else {
    return; // nada cambió
  }

  await sincronizarNotificaciones(userId, recordatorio, await obtenerZonaHoraria(userId));
}