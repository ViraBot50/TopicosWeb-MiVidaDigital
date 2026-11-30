import { apiFetch } from './http';

// Lista tareas con filtros, orden y paginación.
export function listarTareas(filtros = {}) {
  const parametros = new URLSearchParams();

  const campos = [
    'q',
    'estado',
    'prioridad',
    'documento_id',
    'atrasadas',
    'vence_antes',
    'vence_despues',
    'orden',
    'limit',
    'offset',
  ];

  campos.forEach((campo) => {
    const valor = filtros[campo];

    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();

  return apiFetch(
    `/api/tareas${consulta ? `?${consulta}` : ''}`
  );
}

// Crea una tarea.
export function crearTarea(datos) {
  return apiFetch('/api/tareas', {
    metodo: 'POST',
    json: datos,
  });
}

// Consulta el detalle de una tarea.
export function obtenerTarea(id) {
  return apiFetch(`/api/tareas/${id}`);
}

// Actualiza una tarea.
export function actualizarTarea(id, datos) {
  return apiFetch(`/api/tareas/${id}`, {
    metodo: 'PATCH',
    json: datos,
  });
}

// Elimina una tarea.
export function eliminarTarea(id) {
  return apiFetch(`/api/tareas/${id}`, {
    metodo: 'DELETE',
  });
}
