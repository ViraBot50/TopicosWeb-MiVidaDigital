import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { cifrar, descifrar } from '../utils/crypto.js';
import { conFechaActualizacion, escaparLike, sinUndefined } from '../utils/db.js';
import { estadoVencimiento, hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from './perfil.service.js';
import { asegurarDocumento } from './vinculos.service.js';

const COLUMNAS =
  'id,documento_id,nombre,tipo,numero_referencia,institucion_emisora,telefono_contacto,sitio_web,datos_adicionales,created_at,updated_at';
const COLUMNAS_CON_NOTAS = `${COLUMNAS},notas_privadas`;
const PREFIJO_CIFRADO = 'enc1:';
const LIMITE_RELACIONADOS = 20;

// ---------- Notas privadas (cifradas) ----------

async function cifrarNota(texto) {
  return texto == null ? null : `${PREFIJO_CIFRADO}${await cifrar(texto)}`;
}

async function descifrarNota(valor) {
  if (valor == null) return null;
  if (!valor.startsWith(PREFIJO_CIFRADO)) return valor; // insertada a mano en Supabase
  try {
    return await descifrar(valor.slice(PREFIJO_CIFRADO.length));
  } catch (e) {
    console.error('No se pudo descifrar una nota privada:', e.message);
    return null;
  }
}

// ---------- Auxiliares ----------

// En listados las notas no se envían: solo si existen.
function presentarResumen({ notas_privadas, ...ficha }) {
  return { ...ficha, tiene_notas: !!notas_privadas };
}

async function buscarFicha(userId, id) {
  const { data, error } = await supabase
    .from('fichas_informacion').select(COLUMNAS_CON_NOTAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Ficha no encontrada.');
  return data;
}

async function nombresDeDocumentos(userId, fichas) {
  const ids = [...new Set(fichas.map((f) => f.documento_id).filter(Boolean))];
  const mapa = new Map();
  if (!ids.length) return mapa;

  const { data, error } = await supabase
    .from('documentos').select('id,nombre').eq('user_id', userId).in('id', ids);
  if (error) throw Errores.baseDatos(error);

  data.forEach((d) => mapa.set(d.id, d));
  return mapa;
}

// ---------- Consultas ----------

export async function listarFichas(userId, { q, referencia, tipo, documento_id, orden, limit, offset }) {
  let consulta = supabase
    .from('fichas_informacion').select(COLUMNAS_CON_NOTAS, { count: 'exact' }).eq('user_id', userId);

  if (q) consulta = consulta.ilike('nombre', `%${escaparLike(q)}%`);
  if (referencia) consulta = consulta.ilike('numero_referencia', `%${escaparLike(referencia)}%`);
  if (tipo) consulta = consulta.eq('tipo', tipo);
  if (documento_id) consulta = consulta.eq('documento_id', documento_id);

  consulta =
    orden === 'nombre'
      ? consulta.order('nombre', { ascending: true }).order('id', { ascending: true })
      : consulta.order('created_at', { ascending: false }).order('id', { ascending: false });

  const { data, count, error } = await consulta.range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { fichas: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  const documentos = await nombresDeDocumentos(userId, data);
  return {
    fichas: data.map((f) => ({ ...presentarResumen(f), documento: documentos.get(f.documento_id) ?? null })),
    paginacion: { total: count, limit, offset },
  };
}

// Detalle: la ficha (con notas descifradas) + su documento, tareas y recordatorios con sus fechas.
export async function obtenerFicha(userId, id) {
  const { notas_privadas, ...ficha } = await buscarFicha(userId, id);
  const detalle = {
    ...ficha,
    tiene_notas: !!notas_privadas,
    notas_privadas: await descifrarNota(notas_privadas),
    documento: null,
    tareas: [],
    recordatorios: [],
  };
  if (!ficha.documento_id) return detalle;

  const hoy = hoyEnZona(await obtenerZonaHoraria(userId));
  const [documento, tareas, recordatorios] = await Promise.all([
    supabase.from('documentos').select('id,nombre,categoria,fecha_emision,fecha_vencimiento')
      .eq('id', ficha.documento_id).eq('user_id', userId).maybeSingle(),
    supabase.from('tareas').select('id,titulo,estado,prioridad,fecha_limite')
      .eq('user_id', userId).eq('documento_id', ficha.documento_id).neq('estado', 'cancelada')
      .order('fecha_limite', { ascending: true, nullsFirst: false }).limit(LIMITE_RELACIONADOS),
    supabase.from('recordatorios').select('id,titulo,tipo,fecha_evento')
      .eq('user_id', userId).eq('documento_id', ficha.documento_id).eq('activo', true)
      .order('fecha_evento', { ascending: true }).limit(LIMITE_RELACIONADOS),
  ]);
  for (const r of [documento, tareas, recordatorios]) {
    if (r.error) throw Errores.baseDatos(r.error);
  }

  detalle.documento = documento.data
    ? { ...documento.data, estado: estadoVencimiento(documento.data.fecha_vencimiento, hoy) }
    : null;
  detalle.tareas = tareas.data;
  detalle.recordatorios = recordatorios.data;
  return detalle;
}

// ---------- Escritura ----------

export async function crearFicha(userId, datos) {
  await asegurarDocumento(userId, datos.documento_id);

  const { data, error } = await supabase
    .from('fichas_informacion')
    .insert(
      sinUndefined({
        user_id: userId,
        documento_id: datos.documento_id,
        nombre: datos.nombre,
        tipo: datos.tipo,
        numero_referencia: datos.numero_referencia,
        institucion_emisora: datos.institucion_emisora,
        telefono_contacto: datos.telefono_contacto,
        sitio_web: datos.sitio_web,
        notas_privadas: await cifrarNota(datos.notas_privadas),
        datos_adicionales: datos.datos_adicionales ?? undefined, // la columna no admite null: usa su default {}
      })
    )
    .select('id')
    .single();

  if (error) throw Errores.baseDatos(error);
  return obtenerFicha(userId, data.id);
}

export async function actualizarFicha(userId, id, cambios) {
  const actual = await buscarFicha(userId, id);
  const campos = sinUndefined(cambios);

  if (campos.documento_id != null && campos.documento_id !== actual.documento_id) {
    await asegurarDocumento(userId, campos.documento_id);
  }
  if ('notas_privadas' in campos) campos.notas_privadas = await cifrarNota(campos.notas_privadas);
  if (campos.datos_adicionales === null) campos.datos_adicionales = {};

  const { data, error } = await supabase
    .from('fichas_informacion')
    .update(conFechaActualizacion(campos))
    .eq('id', id).eq('user_id', userId)
    .select('id').maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Ficha no encontrada.');

  return obtenerFicha(userId, id);
}

// No borra el documento, las tareas ni los recordatorios vinculados.
export async function eliminarFicha(userId, id) {
  const { data, error } = await supabase
    .from('fichas_informacion').delete().eq('id', id).eq('user_id', userId).select('id');

  if (error) throw Errores.baseDatos(error);
  if (!data.length) throw Errores.noEncontrado('Ficha no encontrada.');
}