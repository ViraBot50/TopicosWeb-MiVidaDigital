import { z } from 'zod';
import { hayCambios, idOpcional, opcional, textoOpcional, vacioANull, vacioAUndefined } from './comunes.js';

const nombre = z.string().trim().min(1, 'El nombre es obligatorio.').max(150, 'Máximo 150 caracteres.');
const tipo = z.string().trim().toLowerCase().min(1, 'Indica el tipo.').max(40, 'Máximo 40 caracteres.');

const telefono = z.preprocess(
  vacioANull,
  z.string().trim().regex(/^[+\d][\d\s().-]{5,29}$/, 'El teléfono no es válido.').nullish()
);

// Sin protocolo se asume https://. Solo http(s) y con un dominio (con punto).
const sitioWeb = z.preprocess(
  vacioANull,
  z.string().trim().max(300, 'Máximo 300 caracteres.')
    .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => {
      try {
        const url = new URL(v);
        return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.');
      } catch {
        return false;
      }
    }, 'El sitio web no es válido.')
    .nullish()
);

const datosAdicionales = z.preprocess(
  vacioANull,
  z.record(
    z.string().min(1, 'El nombre del dato no puede estar vacío.').max(50, 'Máximo 50 caracteres.'),
    z.string({ message: 'Los valores deben ser texto.' }).max(300, 'Máximo 300 caracteres.')
  )
    .refine((o) => Object.keys(o).length <= 20, 'Máximo 20 datos adicionales.')
    .nullish()
);

export const crearFichaSchema = z.object({
  nombre,
  tipo: tipo.default('general'),
  numero_referencia: textoOpcional(100),
  institucion_emisora: textoOpcional(150),
  telefono_contacto: telefono,
  sitio_web: sitioWeb,
  notas_privadas: textoOpcional(5000),
  datos_adicionales: datosAdicionales,
  documento_id: idOpcional,
});

export const actualizarFichaSchema = z
  .object({
    nombre: nombre.optional(),
    tipo: tipo.optional(),
    numero_referencia: textoOpcional(100),
    institucion_emisora: textoOpcional(150),
    telefono_contacto: telefono,
    sitio_web: sitioWeb,
    notas_privadas: textoOpcional(5000),
    datos_adicionales: datosAdicionales,
    documento_id: idOpcional,
  })
  .refine(hayCambios, { message: 'No hay cambios que guardar.' });

export const listarFichasSchema = z.object({
  q: opcional(z.string().trim().max(100)),
  referencia: opcional(z.string().trim().max(100)),
  tipo: opcional(z.string().trim().toLowerCase().max(40)),
  documento_id: opcional(z.coerce.number().int().positive()),
  orden: z.preprocess(vacioAUndefined, z.enum(['recientes', 'nombre']).default('recientes')),
  limit: z.preprocess(vacioAUndefined, z.coerce.number().int().min(1).max(100).default(20)),
  offset: z.preprocess(vacioAUndefined, z.coerce.number().int().min(0).default(0)),
});