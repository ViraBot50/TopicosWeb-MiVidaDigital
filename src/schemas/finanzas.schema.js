import { z } from 'zod';
import {
  fechaIso, hayCambios, idOpcional, opcional, textoOpcional, vacioANull, vacioAUndefined,
} from './comunes.js';

const tipo = z.enum(['ingreso', 'gasto'], { message: 'El tipo debe ser ingreso o gasto.' });
const booleano = (campo) => z.boolean({ message: `${campo} debe ser verdadero o falso.` });
const filtroBooleano = z.enum(['true', 'false']).transform((v) => v === 'true');

// ---------- Categorías financieras ----------
const nombreCategoria = z.string().trim().min(1, 'El nombre es obligatorio.').max(60, 'Máximo 60 caracteres.');
const color = z.preprocess(
  vacioANull,
  z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color hexadecimal, p. ej. #64748b.').nullish()
);

export const crearCategoriaFinancieraSchema = z.object({
  nombre: nombreCategoria,
  tipo,
  color,
  icono: textoOpcional(40),
});

export const actualizarCategoriaFinancieraSchema = z
  .object({
    nombre: nombreCategoria.optional(),
    tipo: z.string().optional().refine((v) => v === undefined, 'El tipo de una categoría no se puede cambiar.'),
    color,
    icono: textoOpcional(40),
    activa: booleano('activa').optional(),
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const listarCategoriasFinancierasSchema = z.object({
  tipo: opcional(tipo),
  activa: opcional(filtroBooleano),
});

// ---------- Movimientos ----------
const concepto = z.string().trim().min(1, 'El concepto es obligatorio.').max(150, 'Máximo 150 caracteres.');

// numeric(14,2): hasta 12 enteros y 2 decimales, mayor que 0.
const monto = z.preprocess(
  (v) => (typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : v),
  z
    .string({ message: 'El monto es obligatorio.' })
    .regex(/^\d{1,12}(\.\d{1,2})?$/, 'El monto debe ser un número mayor a 0, con máximo 2 decimales.')
    .refine((v) => Number(v) > 0, 'El monto debe ser mayor a 0.')
    .transform(Number)
);

const fecha = z.preprocess(vacioAUndefined, fechaIso.optional());

export const crearMovimientoSchema = z.object({
  tipo,
  concepto,
  monto,
  fecha,
  descripcion: textoOpcional(1000),
  categoria_id: idOpcional,
  documento_id: idOpcional,
  metodo_pago: textoOpcional(50),
  es_recurrente: booleano('es_recurrente').default(false),
});

export const actualizarMovimientoSchema = z
  .object({
    tipo: tipo.optional(),
    concepto: concepto.optional(),
    monto: monto.optional(),
    fecha,
    descripcion: textoOpcional(1000),
    categoria_id: idOpcional,
    documento_id: idOpcional,
    metodo_pago: textoOpcional(50),
    es_recurrente: booleano('es_recurrente').optional(),
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const listarMovimientosSchema = z.object({
  desde: opcional(fechaIso),
  hasta: opcional(fechaIso),
  tipo: opcional(tipo),
  categoria_id: opcional(z.coerce.number().int().positive()),
  documento_id: opcional(z.coerce.number().int().positive()),
  es_recurrente: opcional(filtroBooleano),
  q: opcional(z.string().trim().max(100)),
  orden: z.preprocess(vacioAUndefined, z.enum(['fecha_desc', 'fecha_asc', 'monto_desc']).default('fecha_desc')),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});

// Mismos filtros que el listado, sin paginación.
export const exportarMovimientosSchema = listarMovimientosSchema.omit(
  { limit: true, offset: true });