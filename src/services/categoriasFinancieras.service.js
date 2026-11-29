import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { CATEGORIAS_FINANCIERAS_DEFECTO } from '../utils/constantes.js';
import { escaparLike, sinUndefined } from '../utils/db.js';

const COLUMNAS = 'id,nombre,tipo,color,icono,activa,created_at';

// Solo si el usuario no tiene NINGUNA categoría: lo que ya exista (API o Supabase) prevalece.
async function sembrarSiVacio(userId) {
  const { count, error } = await supabase
    .from('categorias_financieras')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) throw Errores.baseDatos(error);
  if (count > 0) return;

  const { error: errorSemilla } = await supabase
    .from('categorias_financieras')
    .upsert(
      CATEGORIAS_FINANCIERAS_DEFECTO.map((c) => ({ ...c, user_id: userId })),
      { onConflict: 'user_id,nombre,tipo', ignoreDuplicates: true } // tolera dos primeras consultas simultáneas
    );
  if (errorSemilla) throw Errores.baseDatos(errorSemilla);
}

async function buscarCategoria(userId, id) {
  const { data, error } = await supabase
    .from('categorias_financieras').select(COLUMNAS).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Categoría no encontrada.');
  return data;
}

// La restricción única distingue mayúsculas; aquí se evita "Comida" y "comida".
async function asegurarNombreLibre(userId, nombre, tipo, exceptoId) {
  let consulta = supabase
    .from('categorias_financieras').select('id')
    .eq('user_id', userId).eq('tipo', tipo).ilike('nombre', escaparLike(nombre)).limit(1);
  if (exceptoId) consulta = consulta.neq('id', exceptoId);

  const { data, error } = await consulta;
  if (error) throw Errores.baseDatos(error);
  if (data.length) throw Errores.conflicto(`Ya tienes una categoría de ${tipo === 'ingreso' ? 'ingresos' : 'gastos'} con ese nombre.`);
}

export async function listarCategoriasFinancieras(userId, { tipo, activa }) {
  await sembrarSiVacio(userId);

  let consulta = supabase.from('categorias_financieras').select(COLUMNAS).eq('user_id', userId);
  if (tipo) consulta = consulta.eq('tipo', tipo);
  if (activa !== undefined) consulta = consulta.eq('activa', activa);

  const { data, error } = await consulta.order('tipo', { ascending: false }).order('nombre'); // ingresos primero
  if (error) throw Errores.baseDatos(error);
  return data;
}

export async function crearCategoriaFinanciera(userId, datos) {
  await asegurarNombreLibre(userId, datos.nombre, datos.tipo);

  const { data, error } = await supabase
    .from('categorias_financieras')
    .insert(sinUndefined({ user_id: userId, nombre: datos.nombre, tipo: datos.tipo, color: datos.color, icono: datos.icono }))
    .select(COLUMNAS)
    .single();

  if (error) throw Errores.baseDatos(error);
  return data;
}

export async function actualizarCategoriaFinanciera(userId, id, cambios) {
  const actual = await buscarCategoria(userId, id);
  const campos = sinUndefined(cambios);

  if (campos.nombre && campos.nombre !== actual.nombre) {
    await asegurarNombreLibre(userId, campos.nombre, actual.tipo, id);
  }

  const { data, error } = await supabase
    .from('categorias_financieras').update(campos)
    .eq('id', id).eq('user_id', userId)
    .select(COLUMNAS).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Categoría no encontrada.');
  return data;
}

export async function eliminarCategoriaFinanciera(userId, id) {
  await buscarCategoria(userId, id);

  const { count, error } = await supabase
    .from('movimientos_financieros')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('categoria_id', id);
  if (error) throw Errores.baseDatos(error);
  if (count > 0) {
    throw Errores.conflicto('Esta categoría tiene movimientos. Desactívala en lugar de eliminarla.');
  }

  const { error: errorBorrado } = await supabase
    .from('categorias_financieras').delete().eq('id', id).eq('user_id', userId);
  if (errorBorrado) throw Errores.baseDatos(errorBorrado);
}