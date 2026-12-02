import { apiFetch } from './http';

// Lista fichas con filtros y paginación.
export function listarFichas(filtros = {}) {
  const parametros = new URLSearchParams();
  const campos = ['q', 'referencia', 'tipo', 'documento_id', 'orden', 'limit', 'offset'];

  campos.forEach((campo) => {
    const valor = filtros[campo];
    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();
  return apiFetch(`/api/fichas${consulta ? `?${consulta}` : ''}`);
}

export function crearFicha(datos) {
  return apiFetch('/api/fichas', { metodo: 'POST', json: datos });
}

export function obtenerFicha(id) {
  return apiFetch(`/api/fichas/${id}`);
}

export function actualizarFicha(id, datos) {
  return apiFetch(`/api/fichas/${id}`, { metodo: 'PATCH', json: datos });
}

export function eliminarFicha(id) {
  return apiFetch(`/api/fichas/${id}`, { metodo: 'DELETE' });
}
