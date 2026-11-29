import supabase from '../config/supabase.js';
import { Errores } from '../errors/AppError.js';
import { diasEntre, estadoVencimiento, hoyEnZona, sumarDias } from '../utils/fechas.js';
import { obtenerZonaHoraria } from './perfil.service.js';

const LIMITE_POR_FUENTE = 500;
const MAX_DIAS_RANGO = 366;

async function consultarEventos(userId, inicio, fin, hoy) {
  const [documentos, recordatorios, tareas] = await Promise.all([
    supabase.from('documentos')
      .select('id,nombre,categoria,fecha_vencimiento')
      .eq('user_id', userId).gte('fecha_vencimiento', inicio).lte('fecha_vencimiento', fin)
      .limit(LIMITE_POR_FUENTE),

    // El vencimiento de documentos se toma de `documentos`, no de su recordatorio automático.
    supabase.from('recordatorios')
      .select('id,titulo,tipo,fecha_evento,documento_id')
      .eq('user_id', userId).eq('activo', true).neq('tipo', 'vencimiento_documento')
      .gte('fecha_evento', inicio).lte('fecha_evento', fin)
      .limit(LIMITE_POR_FUENTE),

    supabase.from('tareas')
      .select('id,titulo,prioridad,estado,fecha_limite,documento_id')
      .eq('user_id', userId).in('estado', ['pendiente', 'en_progreso'])
      .gte('fecha_limite', inicio).lte('fecha_limite', fin)
      .limit(LIMITE_POR_FUENTE),
  ]);

  for (const { error } of [documentos, recordatorios, tareas]) {
    if (error) throw Errores.baseDatos(error);
  }

  const eventos = [
    ...documentos.data.map((d) => ({
      origen: 'documento', origen_id: d.id, titulo: `Vence: ${d.nombre}`, fecha: d.fecha_vencimiento,
      documento_id: d.id, tipo: d.categoria, prioridad: null,
      estado: estadoVencimiento(d.fecha_vencimiento, hoy),
    })),
    ...recordatorios.data.map((r) => ({
      origen: 'recordatorio', origen_id: r.id, titulo: r.titulo, fecha: r.fecha_evento,
      documento_id: r.documento_id, tipo: r.tipo, prioridad: null, estado: null,
    })),
    ...tareas.data.map((t) => ({
      origen: 'tarea', origen_id: t.id, titulo: t.titulo, fecha: t.fecha_limite,
      documento_id: t.documento_id, tipo: null, prioridad: t.prioridad, estado: t.estado,
    })),
  ];

  return eventos.sort(
    (a, b) => a.fecha.localeCompare(b.fecha) || a.origen.localeCompare(b.origen) || a.origen_id - b.origen_id
  );
}

export async function obtenerEventos(userId, { desde, hasta }) {
  const hoy = hoyEnZona(await obtenerZonaHoraria(userId));
  const inicio = desde ?? hoy;
  const fin = hasta ?? sumarDias(inicio, 30);

  if (fin < inicio) {
    throw Errores.validacion('La fecha "hasta" no puede ser anterior a "desde".', [
      { campo: 'hasta', mensaje: 'Debe ser igual o posterior a "desde".' },
    ]);
  }
  if (diasEntre(inicio, fin) > MAX_DIAS_RANGO) {
    throw Errores.validacion(`El rango máximo es de ${MAX_DIAS_RANGO} días.`, [
      { campo: 'hasta', mensaje: 'El rango es demasiado grande.' },
    ]);
  }

  const eventos = await consultarEventos(userId, inicio, fin, hoy);
  return { eventos, rango: { desde: inicio, hasta: fin } };
}

export async function proximosEventos(userId, { dias, limit }) {
  const hoy = hoyEnZona(await obtenerZonaHoraria(userId));
  const fin = sumarDias(hoy, dias);

  const eventos = await consultarEventos(userId, hoy, fin, hoy);
  return { eventos: eventos.slice(0, limit), rango: { desde: hoy, hasta: fin } };
}