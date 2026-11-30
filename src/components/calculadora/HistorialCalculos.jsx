import {
  CalendarDays,
  Eye,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  Calculator,
} from 'lucide-react';

function formatoMoneda(valor) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor) || 0);
}

function formatoFecha(fecha) {
  if (!fecha) return 'Fecha no disponible';

  return new Date(fecha).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function HistorialCalculos({
  calculos,
  cargando,
  paginacion,
  onVerDetalle,
  onEliminar,
  onExportar,
  onCambiarPagina,
}) {
  if (cargando) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <RefreshCw size={18} className="animate-spin" />
          Cargando historial...
        </div>
      </section>
    );
  }

  const total = paginacion?.total ?? calculos.length;
  const offset = paginacion?.offset ?? 0;
  const limit = paginacion?.limit ?? 10;
  const paginaActual = Math.floor(offset / limit) + 1;
  const totalPaginas = Math.max(1, Math.ceil(total / limit));

  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Historial de cálculos
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Consulta tus estimaciones fiscales guardadas.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportar}
          disabled={calculos.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          <FileSpreadsheet size={17} />
          Exportar CSV
        </button>
      </div>

      {calculos.length === 0 ? (
        <div className="py-10 text-center">
          <Calculator
            size={36}
            className="mx-auto mb-3 text-gray-400"
          />
          <p className="font-medium text-gray-700 dark:text-gray-200">
            Todavía no tienes cálculos guardados.
          </p>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Cuando guardes una estimación, aparecerá aquí.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  <th className="px-3 py-3">Cálculo</th>
                  <th className="px-3 py-3">Periodo</th>
                  <th className="px-3 py-3">Base gravable</th>
                  <th className="px-3 py-3">Impuesto estimado</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {calculos.map((calculo) => (
                  <tr
                    key={calculo.id}
                    className="border-b border-gray-100 last:border-0 dark:border-gray-700"
                  >
                    <td className="px-3 py-4">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {calculo.nombre_calculo || 'Cálculo fiscal'}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {formatoFecha(calculo.created_at)}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-gray-600 dark:text-gray-300">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={14} />
                        {calculo.periodo === 'mensual'
                          ? `${calculo.mes}/${calculo.anio}`
                          : calculo.anio}
                      </span>
                    </td>

                    <td className="px-3 py-4 font-medium text-gray-700 dark:text-gray-200">
                      {formatoMoneda(calculo.base_gravable_estimada)}
                    </td>

                    <td className="px-3 py-4 font-semibold text-blue-600 dark:text-blue-400">
                      {formatoMoneda(calculo.impuesto_estimado)}
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onVerDetalle(calculo.id)}
                          title="Ver detalle"
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onEliminar(calculo)}
                          title="Eliminar cálculo"
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Página {paginaActual} de {totalPaginas} · {total} cálculos
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => onCambiarPagina(Math.max(0, offset - limit))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-gray-600"
              >
                Anterior
              </button>

              <button
                type="button"
                disabled={offset + limit >= total}
                onClick={() => onCambiarPagina(offset + limit)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-gray-600"
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default HistorialCalculos;
