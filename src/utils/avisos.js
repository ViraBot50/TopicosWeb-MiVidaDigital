import { DIAS_AVISO_DEFECTO, DIAS_MAX_AVISO_TARDIO, HORA_AVISO, ZONA_HORARIA_DEFECTO } from './constantes.js';
import { diasEntre, hoyEnZona, sumarDias } from './fechas.js';

function zonaSegura(zona) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zona });
    return zona;
  } catch {
    return ZONA_HORARIA_DEFECTO;
  }
}

// Diferencia (ms) entre la hora local de la zona y UTC en un instante dado.
function desfaseZona(msUtc, zona) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zona, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(msUtc));
  const v = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  const comoUtc = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute, +v.second);
  return comoUtc - Math.floor(msUtc / 1000) * 1000;
}

// Convierte "fecha + hora local en una zona" al instante UTC correspondiente.
export function instanteLocal(fechaIso, hora, zona) {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  const [h, m] = hora.split(':').map(Number);
  const referencia = Date.UTC(anio, mes - 1, dia, h, m);

  let instante = referencia - desfaseZona(referencia, zona);
  const ajustado = referencia - desfaseZona(instante, zona); // por cambios de horario
  if (ajustado !== instante) instante = ajustado;
  return new Date(instante);
}

// Texto del aviso según los días que faltan.
export function textoAviso(diasAntes) {
  if (diasAntes <= 0) return 'vence hoy';
  if (diasAntes === 1) return 'vence mañana';
  return `vence en ${diasAntes} días`;
}

/**
 * Calcula los avisos de un recordatorio.
 * - Un aviso por cada día de `diasAnticipacion`, a las `hora` locales del usuario.
 * - Se omiten los que ya pasaron.
 * - Si faltan entre 1 y 6 días, se agrega UN aviso para mañana, salvo que
 *   mañana ya coincida con uno de los avisos normales (p. ej. faltan 2 días).
 * - Si el evento ya venció o es hoy, no hay avisos.
 * Devuelve [{ fecha_programada (ISO UTC), dias_antes }] ordenado por fecha.
 */
export function calcularAvisos({
  fechaEvento,
  diasAnticipacion = DIAS_AVISO_DEFECTO,
  zona = ZONA_HORARIA_DEFECTO,
  hora = HORA_AVISO,
  ahora = new Date(),
}) {
  const zonaOk = zonaSegura(zona);
  const hoy = hoyEnZona(zonaOk, ahora);
  const restantes = diasEntre(hoy, fechaEvento);
  if (restantes < 1) return [];

  const avisos = new Map();
  const agregar = (fechaLocal, diasAntes) => {
    const instante = instanteLocal(fechaLocal, hora, zonaOk);
    if (instante > ahora) {
      avisos.set(instante.toISOString(), { fecha_programada: instante.toISOString(), dias_antes: diasAntes });
    }
  };

  for (const dias of new Set(diasAnticipacion)) agregar(sumarDias(fechaEvento, -dias), dias);

  if (restantes <= DIAS_MAX_AVISO_TARDIO) {
    const mananaYaTieneAviso = [...avisos.values()].some((a) => a.dias_antes === restantes - 1);
    if (!mananaYaTieneAviso) agregar(sumarDias(hoy, 1), restantes - 1);
  }

  return [...avisos.values()].sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada));
}

// Texto de la notificación: "Vence mañana: 10 de marzo de 2027."
export function mensajeAviso(diasAntes, fechaEvento) {
  const texto = textoAviso(diasAntes);
  const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${fechaEvento}T00:00:00Z`)
  );
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}: ${fecha}.`;
}