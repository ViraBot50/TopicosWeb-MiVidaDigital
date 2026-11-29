import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';

export async function asegurarDocumento(userId, documentoId) {
  if (documentoId == null) return;

  const { data, error } = await supabase
    .from('documentos').select('id').eq('id', documentoId).eq('user_id', userId).maybeSingle();

  if (error) throw Errores.baseDatos(error);
  if (!data) {
    throw Errores.validacion('El documento indicado no existe.', [
      { campo: 'documento_id', mensaje: 'No existe o no es tuyo.' },
    ]);
  }
}