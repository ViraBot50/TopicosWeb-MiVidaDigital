import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { conFechaActualizacion, escaparLike, sinUndefined } from '../utils/db.js';
import { hoyEnZona } from '../utils/fechas.js';
import { obtenerZonaHoraria } from './perfil.service.js';
import { asegurarDocumento } from './vinculos.service.js';

import { generarCsv, numeroCsv, textoCsv } from '../utils/csv.js';

const COLUMNAS =
  'id,tipo,concepto,descripcion,monto,moneda,fecha,metodo_pago,es_recurrente,categoria_id,documento_id,created_at,updated_at';

// ---------- Auxiliares ----------

// Consultas aparte (no embed): movimientos tiene dos FK compuestas y el embed podría ser ambiguo.
async function cargarRelaciones(userId, movimientos) {
  const idsCategorias = [...new Set(movimientos.map((m) => m.categoria_id).filter(Boolean))];
  const idsDocumentos = [...new Set(movimientos.map((m) => m.documento_id).filter(Boolean))];

  const [categorias, documentos] = await Promise.all([
    idsCategorias.length
      ? supabase.from('categorias_financieras').select('id,nombre,tipo,color')
          .eq('user_id', userId).in('id', idsCategorias)
      : { data: [] },
    idsDocumentos.length
      ? supabase.from('documentos').select('id,nombre').eq('user_id', userId).in('id', idsDocumentos)
      : { data: [] },
  ]);
  if (categorias.error || documentos.error) throw Errores.baseDatos(categorias.error ?? documentos.error);

  return {
    categorias: new Map(categorias.data.map((c) => [c.id, c])),
    documentos: new Map(documentos.data.map((d) => [d.id, d])),
  };
}

const presentar = (movimiento, { categorias, documentos }) => ({
  ...movimiento,
  categoria: categorias.get(movimiento.categoria_id) ?? null,
  documento: documentos.get(movimiento.documento_id) ?? null,
});

// La categoría debe ser del usuario y del mismo tipo que el movimiento (el esquema no lo garantiza).
async function validarCategoria(userId, categoriaId, tipo, { exigirActiva }) {
  if (categoriaId == null) return;

  const { data, error } = await supabase
    .from('categorias_financieras').select('id,tipo,activa')
    .eq('id', categoriaId).eq('user_id', userId).maybeSingle();
  if (error) throw Errores.baseDatos(error);

  if (!data) {
    throw Errores.validacion('La categoría indicada no existe.', [
      { campo: 'categoria_id', mensaje: 'No existe o no es tuya.' },
    ]);
  }
  if (data.tipo !== tipo) {
    throw Errores.validacion('La categoría no corresponde al tipo de movimiento.', [
      { campo: 'categoria_id', mensaje: `Es una categoría de ${data.tipo === 'ingreso' ? 'ingresos' : 'gastos'}.` },
    ]);
  }
  if (exigirActiva && !data.activa) {
    throw Errores.validacion('La categoría está desactivada.', [
      { campo: 'categoria_id', mensaje: 'Actívala o elige otra.' },
    ]);
  }
}

async function buscarMovimiento(userId, id) {
  const { data, error } = await supabase
    .from('movimientos_financieros').select(COLUMNAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Movimiento no encontrado.');
  return data;
}

// ---------- Consultas ----------

export async function obtenerMovimiento(userId, id) {
  const movimiento = await buscarMovimiento(userId, id);
  return presentar(movimiento, await cargarRelaciones(userId, [movimiento]));
}

const TAMANO_PAGINA = 1000;
const MAX_FILAS_CSV = 20000;

// Compartidos por el listado y el CSV: así los filtros nunca divergen.
function aplicarFiltros(consulta, { desde, hasta, tipo, categoria_id, documento_id, es_recurrente, q }) {
  if (desde) consulta = consulta.gte('fecha', desde);
  if (hasta) consulta = consulta.lte('fecha', hasta);
  if (tipo) consulta = consulta.eq('tipo', tipo);
  if (categoria_id) consulta = consulta.eq('categoria_id', categoria_id);
  if (documento_id) consulta = consulta.eq('documento_id', documento_id);
  if (es_recurrente !== undefined) consulta = consulta.eq('es_recurrente', es_recurrente);
  if (q) consulta = consulta.ilike('concepto', `%${escaparLike(q)}%`);
  return consulta;
}

function ordenar(consulta, orden) {
  if (orden === 'fecha_asc') return consulta.order('fecha', { ascending: true }).order('id', { ascending: true });
  if (orden === 'monto_desc') return consulta.order('monto', { ascending: false }).order('id', { ascending: false });
  return consulta.order('fecha', { ascending: false }).order('id', { ascending: false });
}

/*export async function listarMovimientos(userId, filtros) {
  const { desde, hasta, tipo, categoria_id, documento_id, es_recurrente, q, orden, limit, offset } = filtros;

  let consulta = supabase.from('movimientos_financieros').select(COLUMNAS, { count: 'exact' }).eq('user_id', userId);

  consulta = aplicarFiltros(consulta, filtros);
  consulta = ordenar(consulta, filtros.orden);

  if (desde) consulta = consulta.gte('fecha', desde);
  if (hasta) consulta = consulta.lte('fecha', hasta);
  if (tipo) consulta = consulta.eq('tipo', tipo);
  if (categoria_id) consulta = consulta.eq('categoria_id', categoria_id);
  if (documento_id) consulta = consulta.eq('documento_id', documento_id);
  if (es_recurrente !== undefined) consulta = consulta.eq('es_recurrente', es_recurrente);
  if (q) consulta = consulta.ilike('concepto', `%${escaparLike(q)}%`);

  if (orden === 'fecha_asc') consulta = consulta.order('fecha', { ascending: true }).order('id', { ascending: true });
  else if (orden === 'monto_desc') consulta = consulta.order('monto', { ascending: false }).order('id', { ascending: false });
  else consulta = consulta.order('fecha', { ascending: false }).order('id', { ascending: false });

  const { data, count, error } = await consulta.range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { movimientos: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  const relaciones = await cargarRelaciones(userId, data);
  return {
    movimientos: data.map((m) => presentar(m, relaciones)),
    paginacion: { total: count, limit, offset },
  };
}*/

export async function listarMovimientos(userId, filtros) {
  const { orden, limit, offset } = filtros;

  const base = supabase.from('movimientos_financieros').select(COLUMNAS, { count: 'exact' }).eq('user_id', userId);
  const { data, count, error } = await ordenar(aplicarFiltros(base, filtros), orden).range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { movimientos: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  const relaciones = await cargarRelaciones(userId, data);
  return {
    movimientos: data.map((m) => presentar(m, relaciones)),
    paginacion: { total: count, limit, offset },
  };
}

// ---------- Escritura ----------

export async function crearMovimiento(userId, datos) {
  await validarCategoria(userId, datos.categoria_id, datos.tipo, { exigirActiva: true });
  await asegurarDocumento(userId, datos.documento_id);

  const fecha = datos.fecha ?? hoyEnZona(await obtenerZonaHoraria(userId));

  const { data, error } = await supabase
    .from('movimientos_financieros')
    .insert(
      sinUndefined({
        user_id: userId,
        tipo: datos.tipo,
        concepto: datos.concepto,
        descripcion: datos.descripcion,
        monto: datos.monto,
        fecha,
        categoria_id: datos.categoria_id,
        documento_id: datos.documento_id,
        metodo_pago: datos.metodo_pago,
        es_recurrente: datos.es_recurrente,
      })
    )
    .select('id')
    .single();

  if (error) throw Errores.baseDatos(error);
  return obtenerMovimiento(userId, data.id);
}

export async function actualizarMovimiento(userId, id, cambios) {
  const actual = await buscarMovimiento(userId, id);
  const campos = sinUndefined(cambios);

  const cambioCategoria = campos.categoria_id !== undefined && campos.categoria_id !== actual.categoria_id;
  const cambioTipo = campos.tipo !== undefined && campos.tipo !== actual.tipo;

  // Solo se revalida si cambió la categoría o el tipo; una categoría ya desactivada
  // no impide editar otros campos del movimiento.
  if (cambioCategoria || cambioTipo) {
    const categoriaFinal = campos.categoria_id !== undefined ? campos.categoria_id : actual.categoria_id;
    await validarCategoria(userId, categoriaFinal, campos.tipo ?? actual.tipo, { exigirActiva: cambioCategoria });
  }
  if (campos.documento_id != null && campos.documento_id !== actual.documento_id) {
    await asegurarDocumento(userId, campos.documento_id);
  }

  const { data, error } = await supabase
    .from('movimientos_financieros')
    .update(conFechaActualizacion(campos))
    .eq('id', id).eq('user_id', userId)
    .select('id').maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Movimiento no encontrado.');

  return obtenerMovimiento(userId, id);
}

export async function eliminarMovimiento(userId, id) {
  const { data, error } = await supabase
    .from('movimientos_financieros').delete().eq('id', id).eq('user_id', userId).select('id');

  if (error) throw Errores.baseDatos(error);
  if (!data.length) throw Errores.noEncontrado('Movimiento no encontrado.');
}

// ---------- Exportación CSV ----------

async function todosLosMovimientos(userId, filtros) {
  const filas = [];

  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const base = supabase.from('movimientos_financieros').select(COLUMNAS).eq('user_id', userId);
    const { data, error } = await ordenar(aplicarFiltros(base, filtros), filtros.orden)
      .range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw Errores.baseDatos(error);

    filas.push(...data);
    if (filas.length > MAX_FILAS_CSV) {
      throw Errores.validacion(`Hay demasiados movimientos para exportar (más de ${MAX_FILAS_CSV}). Acota el rango de fechas.`);
    }
    if (data.length < TAMANO_PAGINA) break;
  }
  return filas;
}

// Nombres para el CSV, sin .in() con cientos de ids (la URL se volvería demasiado larga).
async function nombresPorId(tabla, userId) {
  const mapa = new Map();
  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const { data, error } = await supabase
      .from(tabla).select('id,nombre').eq('user_id', userId).order('id').range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw Errores.baseDatos(error);
    data.forEach((fila) => mapa.set(fila.id, fila.nombre));
    if (data.length < TAMANO_PAGINA) break;
  }
  return mapa;
}

export async function exportarMovimientosCsv(userId, filtros) {
  const filas = await todosLosMovimientos(userId, filtros);

  const [categorias, documentos] = await Promise.all([
    nombresPorId('categorias_financieras', userId),
    filas.some((m) => m.documento_id) ? nombresPorId('documentos', userId) : new Map(),
  ]);

  return generarCsv(
    [
      { titulo: 'Fecha', valor: (m) => textoCsv(m.fecha) },
      { titulo: 'Tipo', valor: (m) => textoCsv(m.tipo === 'ingreso' ? 'Ingreso' : 'Gasto') },
      { titulo: 'Concepto', valor: (m) => textoCsv(m.concepto) },
      { titulo: 'Categoría', valor: (m) => textoCsv(categorias.get(m.categoria_id)) },
      { titulo: 'Monto', valor: (m) => numeroCsv(m.monto) },
      { titulo: 'Moneda', valor: (m) => textoCsv(m.moneda) },
      { titulo: 'Método de pago', valor: (m) => textoCsv(m.metodo_pago) },
      { titulo: 'Recurrente', valor: (m) => textoCsv(m.es_recurrente ? 'Sí' : 'No') },
      { titulo: 'Descripción', valor: (m) => textoCsv(m.descripcion) },
      { titulo: 'Comprobante', valor: (m) => textoCsv(documentos.get(m.documento_id)) },
    ],
    filas
  );
}