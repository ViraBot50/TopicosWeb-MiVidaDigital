import { apiFetch } from './http';

// Lista recordatorios aplicando filtros y paginación.
export function listarRecordatorios(filtros = {}) {
  const parametros = new URLSearchParams();

  const campos = [
    'desde',
    'hasta',
    'tipo',
    'activo',
    'documento_id',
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
    `/api/recordatorios${consulta ? `?${consulta}` : ''}`
  );
}

// Crea un recordatorio manual.
export function crearRecordatorio(datos) {
  return apiFetch('/api/recordatorios', {
    metodo: 'POST',
    json: datos,
  });
}

// Obtiene el detalle de un recordatorio.
export function obtenerRecordatorio(id) {
  return apiFetch(`/api/recordatorios/${id}`);
}

// Actualiza un recordatorio existente.
export function actualizarRecordatorio(id, datos) {
  return apiFetch(`/api/recordatorios/${id}`, {
    metodo: 'PATCH',
    json: datos,
  });
}

// Elimina un recordatorio manual.
export function eliminarRecordatorio(id) {
  return apiFetch(`/api/recordatorios/${id}`, {
    metodo: 'DELETE',
  });
}
