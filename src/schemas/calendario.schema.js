import { z } from 'zod';
import { fechaIso, opcional, vacioAUndefined } from './comunes.js';

export const calendarioSchema = z.object({
  desde: opcional(fechaIso),
  hasta: opcional(fechaIso),
});

export const proximosSchema = z.object({
  dias: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(365).default(30)),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(50).default(10)),
});