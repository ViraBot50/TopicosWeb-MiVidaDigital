import { z } from 'zod';
import { opcional, vacioAUndefined } from './comunes.js';

export const listarNotificacionesSchema = z.object({
  no_leidas: opcional(z.enum(['true', 'false']).transform((v) => v === 'true')),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});