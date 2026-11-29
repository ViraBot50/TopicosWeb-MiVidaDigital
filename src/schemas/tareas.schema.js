import { z } from 'zod';
import {
  fechaIso, fechaOpcional, hayCambios, opcional, textoOpcional, vacioANull, vacioAUndefined,
} from './comunes.js';

export const PRIORIDADES = ['baja', 'media', 'alta', 'urgente'];
export const ESTADOS_TAREA = ['pendiente', 'en_progreso', 'completada', 'cancelada'];

const titulo = z.string().trim().min(1, 'El título es obligatorio.').max(150, 'Máximo 150 caracteres.');
const prioridad = z.enum(PRIORIDADES, { message: 'Prioridad no válida.' });
const estado = z.enum(ESTADOS_TAREA, { message: 'Estado no válido.' });
const documentoId = z.preprocess(vacioANull, z.coerce.number().int().positive().nullish());

export const crearTareaSchema = z.object({
  titulo,
  descripcion: textoOpcional(1000),
  prioridad: prioridad.default('media'),
  estado: estado.default('pendiente'),
  fecha_limite: fechaOpcional,
  documento_id: documentoId,
});

export const actualizarTareaSchema = z
  .object({
    titulo: titulo.optional(),
    descripcion: textoOpcional(1000),
    prioridad: prioridad.optional(),
    estado: estado.optional(),
    fecha_limite: fechaOpcional,
    documento_id: documentoId,
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const cambiarEstadoSchema = z.object({ estado });

export const listarTareasSchema = z.object({
  q: opcional(z.string().trim().max(100)),
  estado: opcional(estado),
  prioridad: opcional(prioridad),
  documento_id: opcional(z.coerce.number().int().positive()),
  atrasadas: opcional(z.enum(['true', 'false']).transform((v) => v === 'true')),
  vence_antes: opcional(fechaIso),
  vence_despues: opcional(fechaIso),
  orden: z.preprocess(vacioAUndefined, z.enum(['fecha_limite', 'recientes']).default('fecha_limite')),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});