import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarDays,
  Pencil,
  Trash2,
  Repeat,
  Wallet,
  Receipt,
  FileText,
  Download,
  LoaderCircle,
} from 'lucide-react';

function formatoMoneda(valor) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor) || 0);
}

function formatoFecha(fecha) {
  if (!fecha) return 'Sin fecha';

  const [anio, mes, dia] = fecha.slice(0, 10).split('-');

  return `${dia}/${mes}/${anio}`;
}

function ListaMovimientos({
  movimientos,
  cargando,
  onEditar,
  onEliminar,
  onDescargarDocumento,
  descargandoDocumentoId,
}) {
  if (cargando) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center dark:border-gray-700 dark:bg-gray-800">
        <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Cargando movimientos...
        </p>
      </div>
    );
  }

  if (movimientos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-gray-800">
        <Wallet className="mx-auto mb-3 text-gray-400" size={38} />

        <h3 className="font-semibold text-gray-800 dark:text-white">
          No hay movimientos registrados
        </h3>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Registra tu primer ingreso o gasto para comenzar a llevar el control
          de tus finanzas.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="divide-y divide-gray-100 dark:divide-gray-700">
        {movimientos.map((movimiento) => {
          const esIngreso = movimiento.tipo === 'ingreso';

          return (
            <article
              key={movimiento.id}
              className="flex flex-col gap-4 p-4 transition hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-gray-750"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    esIngreso
                      ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400'
                      : 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400'
                  }`}
                >
                  {esIngreso ? (
                    <ArrowDownCircle size={22} />
                  ) : (
                    <ArrowUpCircle size={22} />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                    {movimiento.concepto}
                  </h3>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <CalendarDays size={13} />
                      {formatoFecha(movimiento.fecha)}
                    </span>

                    <span className="flex items-center gap-1">
                      <Receipt size={13} />
                      {movimiento.categoria?.nombre || 'Sin categoría'}
                    </span>

                    {movimiento.es_recurrente && (
                      <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                        <Repeat size={13} />
                        Recurrente
                      </span>
                    )}
                  </div>

                  {movimiento.descripcion && (
                    <p className="mt-2 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                      {movimiento.descripcion}
                    </p>
                  )}

                  <div className="mt-3">
                    {movimiento.documento ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 dark:text-green-400">
                          <FileText size={14} />
                          {movimiento.documento.nombre}
                        </span>

                        <button
                          type="button"
                          onClick={() => onDescargarDocumento(movimiento.documento)}
                          disabled={descargandoDocumentoId === movimiento.documento.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-950/30"
                        >
                          {descargandoDocumentoId === movimiento.documento.id ? (
                            <LoaderCircle size={14} className="animate-spin" />
                          ) : (
                            <Download size={14} />
                          )}

                          {descargandoDocumentoId === movimiento.documento.id
                            ? 'Descargando...'
                            : 'Descargar comprobante'}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        Sin comprobante
                      </span>
                    )}
                  </div>

                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p
                    className={`font-bold ${
                      esIngreso
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {esIngreso ? '+' : '-'}
                    {formatoMoneda(movimiento.monto)}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {esIngreso ? 'Ingreso' : 'Gasto'}
                    {movimiento.metodo_pago
                      ? ` · ${movimiento.metodo_pago.replaceAll('_', ' ')}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditar(movimiento)}
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/30"
                    title="Editar movimiento"
                    aria-label="Editar movimiento"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onEliminar(movimiento)}
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                    title="Eliminar movimiento"
                    aria-label="Eliminar movimiento"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default ListaMovimientos;
