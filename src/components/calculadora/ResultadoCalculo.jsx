import {
  Calculator,
  TrendingUp,
  TrendingDown,
  Wallet,
  Percent,
  Receipt,
} from 'lucide-react';

function formatoMoneda(valor) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor) || 0);
}

function TarjetaResultado({ icono: Icono, titulo, valor, descripcion }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-3 flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
          <Icono size={20} />
        </div>

        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {titulo}
        </span>
      </div>

      <p className="text-xl font-bold text-gray-900 dark:text-white">
        {valor}
      </p>

      {descripcion && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {descripcion}
        </p>
      )}
    </div>
  );
}

function ResultadoCalculo({ calculo, aviso }) {
  if (!calculo) return null;

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-2">
        <Calculator className="text-blue-600" size={22} />

        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Resultado de la estimación
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TarjetaResultado
          icono={TrendingUp}
          titulo="Ingresos totales"
          valor={formatoMoneda(calculo.total_ingresos)}
        />

        <TarjetaResultado
          icono={TrendingDown}
          titulo="Gastos totales"
          valor={formatoMoneda(calculo.total_gastos)}
        />

        <TarjetaResultado
          icono={Wallet}
          titulo="Base gravable estimada"
          valor={formatoMoneda(calculo.base_gravable_estimada)}
        />

        <TarjetaResultado
          icono={Percent}
          titulo="Porcentaje aplicado"
          valor={`${Number(calculo.porcentaje_aplicado || 0)}%`}
        />

        <TarjetaResultado
          icono={Receipt}
          titulo="Monto fijo aplicado"
          valor={formatoMoneda(calculo.monto_fijo_aplicado)}
        />
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
        <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
          Impuesto estimado
        </p>

        <p className="mt-2 text-3xl font-bold text-blue-900 dark:text-blue-100">
          {formatoMoneda(calculo.impuesto_estimado)}
        </p>
      </div>

      <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
        {aviso ||
          'Estimación informativa basada en la regla seleccionada. No constituye asesoría fiscal ni sustituye tus declaraciones ante el SAT.'}
      </div>
    </section>
  );
}

export default ResultadoCalculo;