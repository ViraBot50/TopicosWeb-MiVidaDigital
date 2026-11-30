import { apiFetch, apiBlob } from './http';

// Consulta las reglas fiscales disponibles.
export function listarReglasImpuestos() {
  return apiFetch('/api/reglas-impuestos?activa=true');
}

// Consulta una regla fiscal específica.
export function obtenerReglaImpuesto(id) {
  return apiFetch(`/api/reglas-impuestos/${id}`);
}

// Ejecuta una simulación sin guardar el resultado.
export function simularCalculo(datos) {
  return apiFetch('/api/calculos/simular', {
    metodo: 'POST',
    json: datos,
  });
}

// Calcula y guarda el resultado.
export function guardarCalculo(datos) {
  return apiFetch('/api/calculos', {
    metodo: 'POST',
    json: datos,
  });
}

// Consulta el historial de cálculos.
export function listarCalculos(filtros = {}) {
  const parametros = new URLSearchParams();

  ['periodo', 'anio', 'regla_id', 'limit', 'offset'].forEach((campo) => {
    const valor = filtros[campo];

    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.append(campo, valor);
    }
  });

  const consulta = parametros.toString();

  return apiFetch(
    `/api/calculos${consulta ? `?${consulta}` : ''}`
  );
}

// Consulta el detalle de un cálculo guardado.
export function obtenerCalculo(id) {
  return apiFetch(`/api/calculos/${id}`);
}

// Elimina un cálculo del historial.
export function eliminarCalculo(id) {
  return apiFetch(`/api/calculos/${id}`, {
    metodo: 'DELETE',
  });
}

// Descarga el historial en formato CSV.
export function exportarCalculos() {
  return apiBlob('/api/calculos/exportar.csv');
}
