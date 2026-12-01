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

// Semilla: solo se crea si el usuario no tiene ninguna categoría financiera.
export const CATEGORIAS_FINANCIERAS_DEFECTO = [
  { nombre: 'Salario', tipo: 'ingreso' },
  { nombre: 'Honorarios', tipo: 'ingreso' },
  { nombre: 'Ventas', tipo: 'ingreso' },
  { nombre: 'Otros ingresos', tipo: 'ingreso' },
  { nombre: 'Vivienda', tipo: 'gasto' },
  { nombre: 'Alimentación', tipo: 'gasto' },
  { nombre: 'Transporte', tipo: 'gasto' },
  { nombre: 'Salud', tipo: 'gasto' },
  { nombre: 'Servicios', tipo: 'gasto' },
  { nombre: 'Educación', tipo: 'gasto' },
  { nombre: 'Impuestos', tipo: 'gasto' },
  { nombre: 'Otros gastos', tipo: 'gasto' },
];

// Semilla: solo se crea si el usuario no tiene ninguna regla. Es una ESTIMACIÓN ilustrativa.
// Fuente: Ley del ISR, arts. 113-E y 113-F (RESICO, personas físicas), ejercicio 2026.
export const REGLAS_IMPUESTOS_DEFECTO = [
  {
    nombre: 'RESICO personas físicas 2026 (ilustrativa)',
    descripcion:
      'Régimen Simplificado de Confianza (LISR arts. 113-E y 113-F, ejercicio 2026). La tasa depende de los ingresos cobrados del periodo, sin IVA y sin deducciones, y se aplica al total. Estimación informativa: verifica tu caso en el SAT.',
    base_calculo: 'ingresos',
    porcentaje: 0,
    monto_fijo: 0,
    tramos: {
      mensual: [
        { hasta: 25000, tasa: 1 },
        { hasta: 50000, tasa: 1.1 },
        { hasta: 83333.33, tasa: 1.5 },
        { hasta: 208333.33, tasa: 2 },
        { hasta: 3500000, tasa: 2.5 },
      ],
      anual: [
        { hasta: 300000, tasa: 1 },
        { hasta: 600000, tasa: 1.1 },
        { hasta: 1000000, tasa: 1.5 },
        { hasta: 2500000, tasa: 2 },
        { hasta: 3500000, tasa: 2.5 },
      ],
    },
  },
];

export const ETIQUETAS_DEFECTO = ['Importante', 'Seguro', 'Por renovar', 'Original'];