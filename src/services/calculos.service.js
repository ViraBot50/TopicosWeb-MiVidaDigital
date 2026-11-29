import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { calcularImpuesto } from '../utils/calculo.js';
import { buscarRegla } from './reglas.service.js';

import { generarCsv, numeroCsv, textoCsv } from '../utils/csv.js';

const COLUMNAS_LISTA =
  'id,regla_id,nombre_calculo,periodo,fecha_inicio,fecha_fin,total_ingresos,total_gastos,base_gravable_estimada,porcentaje_aplicado,monto_fijo_aplicado,impuesto_estimado,created_at';
const COLUMNAS = `${COLUMNAS_LISTA},detalle_calculo`;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TAMANO_PAGINA = 1000;

// ---------- Auxiliares ----------

function rangoPeriodo({ periodo, anio, mes }) {
  if (periodo === 'anual') return { inicio: `${anio}-01-01`, fin: `${anio}-12-31` };
  const mm = String(mes).padStart(2, '0');
  const ultimoDia = String(new Date(Date.UTC(anio, mes, 0)).getUTCDate()).padStart(2, '0');
  return { inicio: `${anio}-${mm}-01`, fin: `${anio}-${mm}-${ultimoDia}` };
}

// Suma en centavos (enteros) y recorre todas las páginas: PostgREST limita las filas por consulta.
async function totalesDelPeriodo(userId, inicio, fin) {
  const totales = { ingreso: { centavos: 0, n: 0 }, gasto: { centavos: 0, n: 0 } };

  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const { data, error } = await supabase
      .from('movimientos_financieros').select('tipo,monto')
      .eq('user_id', userId).gte('fecha', inicio).lte('fecha', fin)
      .order('id').range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw Errores.baseDatos(error);

    for (const m of data) {
      totales[m.tipo].centavos += Math.round(Number(m.monto) * 100);
      totales[m.tipo].n += 1;
    }
    if (data.length < TAMANO_PAGINA) break;
  }
  return totales;
}

const presentar = (fila) => ({
  ...fila,
  anio: Number(fila.fecha_inicio.slice(0, 4)),
  mes: fila.periodo === 'mensual' ? Number(fila.fecha_inicio.slice(5, 7)) : null,
});

async function calcular(userId, datos) {
  const regla = await buscarRegla(userId, datos.regla_id).catch((e) => {
    if (e.status === 404) {
      throw Errores.validacion('La regla indicada no existe.', [{ campo: 'regla_id', mensaje: 'No existe o no es tuya.' }]);
    }
    throw e;
  });
  if (!regla.activa) {
    throw Errores.validacion('La regla está desactivada.', [{ campo: 'regla_id', mensaje: 'Actívala o elige otra.' }]);
  }

  const { inicio, fin } = rangoPeriodo(datos);
  const totales = await totalesDelPeriodo(userId, inicio, fin);

  const resultado = calcularImpuesto({
    regla,
    periodo: datos.periodo,
    totalIngresos: totales.ingreso.centavos / 100,
    totalGastos: totales.gasto.centavos / 100,
  });

  const etiquetaPeriodo = datos.periodo === 'anual' ? `${datos.anio}` : `${MESES[datos.mes - 1]} ${datos.anio}`;
  const { tramo_aplicado, pasos, ...numeros } = resultado;

  return {
    regla_id: regla.id,
    nombre_calculo: datos.nombre ?? `${regla.nombre} – ${etiquetaPeriodo}`,
    periodo: datos.periodo,
    fecha_inicio: inicio,
    fecha_fin: fin,
    ...numeros,
    // Copia de lo usado: el historial no cambia si la regla se edita o se borra después.
    detalle_calculo: {
      regla: {
        id: regla.id,
        nombre: regla.nombre,
        base_calculo: regla.base_calculo,
        porcentaje: regla.porcentaje,
        monto_fijo: regla.monto_fijo,
        tabla: regla.tramos?.[datos.periodo] ?? null,
      },
      movimientos: { ingresos: totales.ingreso.n, gastos: totales.gasto.n },
      tramo_aplicado,
      pasos,
    },
  };
}

// ---------- Operaciones ----------

export async function simularCalculo(userId, datos) {
  const calculo = await calcular(userId, datos);
  return presentar({ id: null, created_at: null, ...calculo });
}

export async function crearCalculo(userId, datos) {
  const calculo = await calcular(userId, datos);

  const { data, error } = await supabase
    .from('calculos_impuestos').insert({ user_id: userId, ...calculo }).select(COLUMNAS).single();

  if (error) throw Errores.baseDatos(error);
  return presentar(data);
}

const MAX_FILAS_CSV = 20000;

function filtrarCalculos(consulta, { periodo, anio, regla_id }) {
  if (periodo) consulta = consulta.eq('periodo', periodo);
  if (anio) consulta = consulta.gte('fecha_inicio', `${anio}-01-01`).lte('fecha_inicio', `${anio}-12-31`);
  if (regla_id) consulta = consulta.eq('regla_id', regla_id);
  return consulta;
}

/*export async function listarCalculos(userId, { periodo, anio, regla_id, limit, offset }) {
  let consulta = supabase.from('calculos_impuestos').select(COLUMNAS_LISTA, { count: 'exact' }).eq('user_id', userId);

  if (periodo) consulta = consulta.eq('periodo', periodo);
  if (anio) consulta = consulta.gte('fecha_inicio', `${anio}-01-01`).lte('fecha_inicio', `${anio}-12-31`);
  if (regla_id) consulta = consulta.eq('regla_id', regla_id);

  const { data, count, error } = await consulta
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { calculos: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  return { calculos: data.map(presentar), paginacion: { total: count, limit, offset } };
}*/

export async function listarCalculos(userId, filtros) {
  const { limit, offset } = filtros;

  const base = supabase.from('calculos_impuestos').select(COLUMNAS_LISTA, { count: 'exact' }).eq('user_id', userId);
  const { data, count, error } = await filtrarCalculos(base, filtros)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error?.code === 'PGRST103') {
    return { calculos: [], paginacion: { total: null, limit, offset } }; // página fuera de rango
  }
  if (error) throw Errores.baseDatos(error);

  return { calculos: data.map(presentar), paginacion: { total: count, limit, offset } };
}

export async function obtenerCalculo(userId, id) {
  const { data, error } = await supabase
    .from('calculos_impuestos').select(COLUMNAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Cálculo no encontrado.');
  return presentar(data);
}

export async function eliminarCalculo(userId, id) {
  const { data, error } = await supabase
    .from('calculos_impuestos').delete().eq('id', id).eq('user_id', userId).select('id');

  if (error) throw Errores.baseDatos(error);
  if (!data.length) throw Errores.noEncontrado('Cálculo no encontrado.');
}

// ---------- Exportación CSV ----------

export async function exportarCalculosCsv(userId, filtros) {
  const filas = [];

  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const base = supabase.from('calculos_impuestos').select(COLUMNAS_LISTA).eq('user_id', userId);
    const { data, error } = await filtrarCalculos(base, filtros)
      .order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw Errores.baseDatos(error);

    filas.push(...data.map(presentar));
    if (filas.length > MAX_FILAS_CSV) {
      throw Errores.validacion(`Hay demasiados cálculos para exportar (más de ${MAX_FILAS_CSV}). Acota los filtros.`);
    }
    if (data.length < TAMANO_PAGINA) break;
  }

  return generarCsv(
    [
      { titulo: 'Cálculo', valor: (c) => textoCsv(c.nombre_calculo) },
      { titulo: 'Periodo', valor: (c) => textoCsv(c.periodo === 'anual' ? 'Anual' : 'Mensual') },
      { titulo: 'Año', valor: (c) => textoCsv(c.anio) },
      { titulo: 'Mes', valor: (c) => textoCsv(c.mes) },
      { titulo: 'Desde', valor: (c) => textoCsv(c.fecha_inicio) },
      { titulo: 'Hasta', valor: (c) => textoCsv(c.fecha_fin) },
      { titulo: 'Total ingresos', valor: (c) => numeroCsv(c.total_ingresos) },
      { titulo: 'Total gastos', valor: (c) => numeroCsv(c.total_gastos) },
      { titulo: 'Base estimada', valor: (c) => numeroCsv(c.base_gravable_estimada) },
      { titulo: 'Porcentaje aplicado (%)', valor: (c) => String(Number(c.porcentaje_aplicado)) },
      { titulo: 'Monto fijo', valor: (c) => numeroCsv(c.monto_fijo_aplicado) },
      { titulo: 'Impuesto estimado', valor: (c) => numeroCsv(c.impuesto_estimado) },
      { titulo: 'Fecha del cálculo', valor: (c) => textoCsv(c.created_at) },
    ],
    filas
  );
}