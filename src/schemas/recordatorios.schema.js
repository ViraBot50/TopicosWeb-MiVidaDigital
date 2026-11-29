import { z } from 'zod';
import { fechaIso, hayCambios, opcional, textoOpcional, vacioANull, vacioAUndefined } from './comunes.js';

const TIPOS_MANUALES = ['pago', 'tramite', 'personal', 'otro'];
const TIPOS = ['vencimiento_documento', ...TIPOS_MANUALES];

const titulo = z.string().trim().min(1, 'El título es obligatorio.').max(150, 'Máximo 150 caracteres.');

const diasAnticipacion = z
  .array(z.number().int().min(0).max(365), { message: 'Los días de aviso deben ser una lista de números.' })
  .min(1, 'Indica al menos un día de aviso.')
  .max(6, 'Máximo 6 avisos.');

const documentoId = z.preprocess(vacioANull, z.coerce.number().int().positive().nullish());

export const crearRecordatorioSchema = z.object({
  titulo,
  descripcion: textoOpcional(1000),
  tipo: z.enum(TIPOS_MANUALES, { message: 'Tipo no válido.' }).default('personal'),
  fecha_evento: fechaIso,
  dias_anticipacion: diasAnticipacion.optional(),
  documento_id: documentoId,
});

export const actualizarRecordatorioSchema = z
  .object({
    titulo: titulo.optional(),
    descripcion: textoOpcional(1000),
    tipo: z.enum(TIPOS_MANUALES, { message: 'Tipo no válido.' }).optional(),
    fecha_evento: fechaIso.optional(),
    dias_anticipacion: diasAnticipacion.optional(),
    documento_id: documentoId,
    activo: z.boolean({ message: 'activo debe ser verdadero o falso.' }).optional(),
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const listarRecordatoriosSchema = z.object({
  desde: opcional(fechaIso),
  hasta: opcional(fechaIso),
  tipo: opcional(z.enum(TIPOS)),
  activo: opcional(z.enum(['true', 'false']).transform((v) => v === 'true')),
  documento_id: opcional(z.coerce.number().int().positive()),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});