import { apiFetch, apiBlob } from './http';

// Lista las categorías financieras del usuario.
export function listarCategoriasFinancieras(filtros = {}) {
  const parametros = new URLSearchParams();

  ['tipo', 'activa'].forEach((campo) => {
    const valor = filtros[campo];

    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();

  return apiFetch(
    `/api/categorias-financieras${consulta ? `?${consulta}` : ''}`
  );
}

// Lista y filtra los movimientos financieros.
export function listarMovimientos(filtros = {}) {
  const parametros = new URLSearchParams();

  [
    'desde',
    'hasta',
    'tipo',
    'categoria_id',
    'documento_id',
    'es_recurrente',
    'q',
    'orden',
    'limit',
    'offset',
  ].forEach((campo) => {
    const valor = filtros[campo];

    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();

  return apiFetch(
    `/api/movimientos${consulta ? `?${consulta}` : ''}`
  );
}

// Registra un ingreso o gasto.
export function crearMovimiento(datos) {
  return apiFetch('/api/movimientos', {
    metodo: 'POST',
    json: datos,
  });
}

// Actualiza un movimiento existente.
export function actualizarMovimiento(id, datos) {
  return apiFetch(`/api/movimientos/${id}`, {
    metodo: 'PATCH',
    json: datos,
  });
}

// Elimina un movimiento.
export function eliminarMovimiento(id) {
  return apiFetch(`/api/movimientos/${id}`, {
    metodo: 'DELETE',
  });
}

export function exportarMovimientos() {
  return apiBlob('/api/movimientos/exportar.csv');
}
