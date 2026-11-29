import { Errores } from '../errors/AppError.js';

export const AVISO_FISCAL =
  'Estimación informativa basada en la regla seleccionada. No constituye asesoría fiscal ni sustituye tus declaraciones ante el SAT.';

const aCentavos = (pesos) => Math.round(Number(pesos) * 100);
const moneda = (centavos) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(centavos / 100);

// Calcula con enteros (centavos y diezmilésimas de %) para no arrastrar errores de punto flotante.
// Redondeo al centavo "half-up". Con `tramos`, la tasa del renglón se aplica al TOTAL de la base (como el RESICO).
export function calcularImpuesto({ regla, periodo, totalIngresos, totalGastos }) {
  const ingresos = aCentavos(totalIngresos);
  const gastos = aCentavos(totalGastos);
  const neto = ingresos - gastos;
  const base = regla.base_calculo === 'ingresos' ? ingresos : Math.max(neto, 0);

  let tasa = Number(regla.porcentaje);
  let tramo = null;

  if (regla.tramos) {
    const tabla = regla.tramos[periodo];
    if (!tabla?.length) {
      throw Errores.validacion(`La regla no tiene tabla de tasas para el periodo ${periodo}.`, [
        { campo: 'periodo', mensaje: 'Elige otra regla u otro periodo.' },
      ]);
    }
    tramo = tabla.find((t) => base <= aCentavos(t.hasta));
    if (!tramo) {
      throw Errores.validacion(
        `Tus ingresos del periodo (${moneda(base)}) superan el límite de la regla (${moneda(aCentavos(tabla.at(-1).hasta))}).`,
        [{ campo: 'regla_id', mensaje: 'Esta regla no aplica para ese monto.' }]
      );
    }
    tasa = Number(tramo.tasa);
  }

  const fijo = aCentavos(regla.monto_fijo);
  const variable = Number((BigInt(base) * BigInt(Math.round(tasa * 10000)) + 500000n) / 1000000n);
  const impuesto = variable + fijo;

  const pasos = [
    regla.base_calculo === 'ingresos'
      ? `Base = ingresos del periodo = ${moneda(base)}`
      : `Base = ingresos − gastos = ${moneda(ingresos)} − ${moneda(gastos)} = ${moneda(base)}${neto < 0 ? ' (no puede ser negativa)' : ''}`,
    tramo ? `Tasa de la tabla (ingresos hasta ${moneda(aCentavos(tramo.hasta))}): ${tasa}%` : `Tasa de la regla: ${tasa}%`,
    `Impuesto estimado = ${moneda(base)} × ${tasa}%${fijo ? ` + ${moneda(fijo)}` : ''} = ${moneda(impuesto)}`,
  ];

  return {
    total_ingresos: ingresos / 100,
    total_gastos: gastos / 100,
    base_gravable_estimada: base / 100,
    porcentaje_aplicado: tasa,
    monto_fijo_aplicado: fijo / 100,
    impuesto_estimado: impuesto / 100,
    tramo_aplicado: tramo,
    pasos,
  };
}