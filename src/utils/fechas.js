import { ZONA_HORARIA_DEFECTO } from './constantes.js';

// Fecha de hoy (AAAA-MM-DD) en la zona horaria del usuario.
export function hoyEnZona(zona, ahora = new Date()) {
  const formatear = (z) => new Intl.DateTimeFormat('en-CA', { timeZone: z }).format(ahora);
  try {
    return formatear(zona);
  } catch {
    return formatear(ZONA_HORARIA_DEFECTO);
  }
}

// Días completos entre dos fechas AAAA-MM-DD (negativo si "hasta" es anterior).
export function diasEntre(desdeIso, hastaIso) {
  return Math.round((Date.parse(`${hastaIso}T00:00:00Z`) - Date.parse(`${desdeIso}T00:00:00Z`)) / 86400000);
}

export function sumarDias(iso, dias) {
  const fecha = new Date(`${iso}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

export function estadoVencimiento(fechaVencimiento, hoy) {
  if (!fechaVencimiento) return 'sin_vencimiento';
  if (fechaVencimiento < hoy) return 'vencido';
  if (fechaVencimiento <= sumarDias(hoy, 30)) return 'por_vencer';
  return 'vigente';
}