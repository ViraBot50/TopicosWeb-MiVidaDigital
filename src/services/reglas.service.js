import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { REGLAS_IMPUESTOS_DEFECTO } from '../utils/constantes.js';
import { conFechaActualizacion, escaparLike, sinUndefined } from '../utils/db.js';

export const COLUMNAS_REGLA =
  'id,nombre,descripcion,base_calculo,porcentaje,monto_fijo,tramos,activa,created_at,updated_at';

// Solo si el usuario no tiene NINGUNA regla: lo que ya exista (API o Supabase) prevalece.
async function sembrarSiVacio(userId) {
  const { count, error } = await supabase
    .from('reglas_impuestos').select('id', { count: 'exact', head: true }).eq('user_id', userId);
  if (error) throw Errores.baseDatos(error);
  if (count > 0) return;

  const { error: errorSemilla } = await supabase
    .from('reglas_impuestos')
    .upsert(
      REGLAS_IMPUESTOS_DEFECTO.map((r) => ({ ...r, user_id: userId })),
      { onConflict: 'user_id,nombre', ignoreDuplicates: true } // tolera dos primeras consultas simultáneas
    );
  if (errorSemilla) throw Errores.baseDatos(errorSemilla);
}

export async function buscarRegla(userId, id) {
  const { data, error } = await supabase
    .from('reglas_impuestos').select(COLUMNAS_REGLA).eq('id', id).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Regla no encontrada.');
  return data;
}

async function asegurarNombreLibre(userId, nombre, exceptoId) {
  let consulta = supabase
    .from('reglas_impuestos').select('id').eq('user_id', userId).ilike('nombre', escaparLike(nombre)).limit(1);
  if (exceptoId) consulta = consulta.neq('id', exceptoId);

  const { data, error } = await consulta;
  if (error) throw Errores.baseDatos(error);
  if (data.length) throw Errores.conflicto('Ya tienes una regla con ese nombre.');
}

export async function listarReglas(userId, { activa }) {
  await sembrarSiVacio(userId);

  let consulta = supabase.from('reglas_impuestos').select(COLUMNAS_REGLA).eq('user_id', userId);
  if (activa !== undefined) consulta = consulta.eq('activa', activa);

  const { data, error } = await consulta.order('id');
  if (error) throw Errores.baseDatos(error);
  return data;
}

export async function crearRegla(userId, datos) {
  await asegurarNombreLibre(userId, datos.nombre);

  const { data, error } = await supabase
    .from('reglas_impuestos')
    .insert(
      sinUndefined({
        user_id: userId,
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        base_calculo: datos.base_calculo,
        porcentaje: datos.porcentaje,
        monto_fijo: datos.monto_fijo,
        tramos: datos.tramos,
      })
    )
    .select(COLUMNAS_REGLA)
    .single();

  if (error) throw Errores.baseDatos(error);
  return data;
}

export async function actualizarRegla(userId, id, cambios) {
  const actual = await buscarRegla(userId, id);
  const campos = sinUndefined(cambios);

  if (campos.nombre && campos.nombre !== actual.nombre) await asegurarNombreLibre(userId, campos.nombre, id);

  const { data, error } = await supabase
    .from('reglas_impuestos')
    .update(conFechaActualizacion(campos))
    .eq('id', id).eq('user_id', userId)
    .select(COLUMNAS_REGLA).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) throw Errores.noEncontrado('Regla no encontrada.');
  return data;
}

// El historial no se pierde: guarda una copia de la regla y regla_id pasa a null.
export async function eliminarRegla(userId, id) {
  const { data, error } = await supabase
    .from('reglas_impuestos').delete().eq('id', id).eq('user_id', userId).select('id');

  if (error) throw Errores.baseDatos(error);
  if (!data.length) throw Errores.noEncontrado('Regla no encontrada.');
}