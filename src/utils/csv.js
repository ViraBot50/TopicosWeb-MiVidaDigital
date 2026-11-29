// Celdas que Excel/Sheets interpretarían como fórmula (inyección CSV).
const FORMULA = /^[\t\r]|^\s*[=+\-@]/;

// Texto: neutraliza fórmulas y escapa comas, comillas y saltos de línea.
export function textoCsv(valor) {
  if (valor === null || valor === undefined) return '';
  let texto = String(valor);
  if (FORMULA.test(texto)) texto = `'${texto}`;
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

// Números: tal cual (un monto negativo es válido y no debe llevar apóstrofo).
export const numeroCsv = (valor, decimales = 2) =>
  valor === null || valor === undefined ? '' : Number(valor).toFixed(decimales);

// columnas: [{ titulo, valor: (fila) => celda ya escapada }]
export function generarCsv(columnas, filas) {
  const encabezado = columnas.map((c) => textoCsv(c.titulo)).join(',');
  const lineas = filas.map((fila) => columnas.map((c) => c.valor(fila)).join(','));
  return `\uFEFF${[encabezado, ...lineas].join('\r\n')}\r\n`;
}

export function enviarCsv(res, csv, nombreBase, fecha) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${nombreBase}_${fecha}.csv"`);
  res.send(csv);
}