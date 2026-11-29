import { apiFetch } from './http';

// Obtener eventos de un rango de fechas.
export function listarEventosCalendario(desde, hasta) {
  const parametros = new URLSearchParams({
    desde,
    hasta,
  });

  return apiFetch(`/api/calendario?${parametros.toString()}`);
}

// Obtener los eventos próximos desde la fecha actual.
export function listarEventosProximos(dias = 30, limit = 10) {
  const parametros = new URLSearchParams({
    dias: String(dias),
    limit: String(limit),
  });

  return apiFetch(`/api/calendario/proximos?${parametros.toString()}`);
}
