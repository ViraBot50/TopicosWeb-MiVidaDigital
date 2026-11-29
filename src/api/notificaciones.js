import { apiFetch } from './http';

// Obtener la lista de notificaciones.
export function listarNotificaciones(filtros = {}) {
  const parametros = new URLSearchParams();

  const campos = ['no_leidas', 'limit', 'offset'];

  campos.forEach((campo) => {
    const valor = filtros[campo];

    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();

  return apiFetch(
    `/api/notificaciones${consulta ? `?${consulta}` : ''}`
  );
}

// Obtener el número de notificaciones sin leer.
export function obtenerContadorNotificaciones() {
  return apiFetch('/api/notificaciones/contador');
}

// Marcar una notificación como leída.
export function marcarNotificacionLeida(id) {
  return apiFetch(`/api/notificaciones/${id}/leida`, {
    metodo: 'PATCH',
  });
}

// Marcar todas las notificaciones como leídas.
export function marcarTodasLeidas() {
  return apiFetch('/api/notificaciones/leer-todas', {
    metodo: 'POST',
  });
}
