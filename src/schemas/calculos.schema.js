import { z } from 'zod';
import { hayCambios, opcional, textoOpcional, vacioANull, vacioAUndefined } from './comunes.js';

const aNumero = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
const maxDecimales = (n) => (v) => Math.abs(v * 10 ** n - Math.round(v * 10 ** n)) < 1e-6;

const tasa = z.preprocess(
  aNumero,
  z.number({ message: 'La tasa debe ser un número.' })
    .min(0, 'La tasa no puede ser negativa.').max(100, 'La tasa no puede pasar de 100.')
    .refine(maxDecimales(4), 'Máximo 4 decimales.')
);
const importe = z.preprocess(
  aNumero,
  z.number({ message: 'El importe debe ser un número.' })
    .min(0, 'No puede ser negativo.').max(999999999999.99, 'El importe es demasiado grande.')
    .refine(maxDecimales(2), 'Máximo 2 decimales.')
);

// Tabla de tasas por renglón: { hasta, tasa }, con "hasta" creciente.
const tabla = z
  .array(z.object({ hasta: importe.refine((v) => v > 0, 'El límite debe ser mayor a 0.'), tasa }),
    { message: 'La tabla debe ser una lista de tramos.' })
  .min(1, 'Agrega al menos un tramo.')
  .max(10, 'Máximo 10 tramos.')
  .refine((t) => t.every((x, i) => i === 0 || x.hasta > t[i - 1].hasta), 'Los límites "hasta" deben ir de menor a mayor.');

const tramos = z
  .object({ mensual: tabla.optional(), anual: tabla.optional() })
  .refine((o) => o.mensual || o.anual, 'Indica al menos una tabla (mensual o anual).');

// ---------- Reglas ----------
const nombre = z.string().trim().min(1, 'El nombre es obligatorio.').max(100, 'Máximo 100 caracteres.');
const baseCalculo = z.enum(['ingresos', 'ingresos_menos_gastos'], { message: 'Base de cálculo no válida.' });

export const crearReglaSchema = z.object({
  nombre,
  descripcion: textoOpcional(500),
  base_calculo: baseCalculo,
  porcentaje: tasa.default(0),
  monto_fijo: importe.default(0),
  tramos: z.preprocess(vacioANull, tramos.nullish()),
});

export const actualizarReglaSchema = z
  .object({
    nombre: nombre.optional(),
    descripcion: textoOpcional(500),
    base_calculo: baseCalculo.optional(),
    porcentaje: tasa.optional(),
    monto_fijo: importe.optional(),
    tramos: z.preprocess(vacioANull, tramos.nullish()),
    activa: z.boolean({ message: 'activa debe ser verdadero o falso.' }).optional(),
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const listarReglasSchema = z.object({
  activa: opcional(z.enum(['true', 'false']).transform((v) => v === 'true')),
});

// ---------- Cálculos ----------
export const calculoSchema = z
  .object({
    regla_id: z.coerce.number({ message: 'Elige una regla.' }).int().positive('Elige una regla.'),
    periodo: z.enum(['mensual', 'anual'], { message: 'El periodo debe ser mensual o anual.' }),
    anio: z.coerce.number({ message: 'Indica el año.' }).int().min(2000, 'Año no válido.').max(2100, 'Año no válido.'),
    mes: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1, 'Mes no válido.').max(12, 'Mes no válido.').optional()),
    nombre: textoOpcional(120),
  })
  .superRefine((o, ctx) => {
    if (o.periodo === 'mensual' && !o.mes) {
      ctx.addIssue({ code: 'custom', path: ['mes'], message: 'Indica el mes (1 a 12).' });
    }
  });

export const listarCalculosSchema = z.object({
  periodo: opcional(z.enum(['mensual', 'anual'])),
  anio: opcional(z.coerce.number().int().min(2000).max(2100)),
  regla_id: opcional(z.coerce.number().int().positive()),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});

export const exportarCalculosSchema = listarCalculosSchema.omit({ limit: true, offset: true });