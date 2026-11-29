export const CATEGORIAS_DOCUMENTO = [
  { slug: 'identidad', nombre: 'Identidad' },
  { slug: 'vivienda', nombre: 'Vivienda' },
  { slug: 'salud', nombre: 'Salud' },
  { slug: 'vehiculos', nombre: 'Vehículos' },
  { slug: 'trabajo', nombre: 'Trabajo' },
  { slug: 'finanzas', nombre: 'Finanzas' },
];

export const SLUGS_CATEGORIAS = CATEGORIAS_DOCUMENTO.map((c) => c.slug);

export const ZONA_HORARIA_DEFECTO = 'America/Mexico_City';

export const TIPOS_DOCUMENTO_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png'];

export const HORA_AVISO = '09:00';            // hora local del usuario a la que se programan los avisos
export const DIAS_AVISO_DEFECTO = [30, 7, 1];
export const DIAS_MAX_AVISO_TARDIO = 6;       // si faltan 6 días o menos, se agrega el aviso de "mañana"