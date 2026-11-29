import {
  Bell,
  CalendarDays,
  Clock,
  Pencil,
  Trash2,
  FileText,
  Power,
} from 'lucide-react';

const TIPOS = {
  pago: 'Pago',
  tramite: 'Trámite',
  personal: 'Personal',
  otro: 'Otro',
  vencimiento_documento: 'Vencimiento de documento',
};

function formatearFecha(fecha) {
  if (!fecha) return 'Sin fecha';

  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function ListaRecordatorios({
  recordatorios = [],
  cargando = false,
  onEditar,
  onEliminar,
  onCambiarEstado,
}) {
  if (cargando) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-800">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cargando recordatorios...
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Mis recordatorios
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Consulta y administra tus próximos avisos.
        </p>
      </div>

      {recordatorios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-800">
          <Bell size={32} className="mx-auto text-slate-400" />

          <h3 className="mt-3 font-semibold text-slate-800 dark:text-white">
            No tienes recordatorios
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cuando registres uno, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recordatorios.map((recordatorio) => {
            const automatico =
              recordatorio.tipo === 'vencimiento_documento';

            return (
              <article
                key={recordatorio.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      automatico
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                    }`}>
                      {automatico ? <FileText size={20} /> : <Bell size={20} />}
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {recordatorio.titulo}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {TIPOS[recordatorio.tipo] || recordatorio.tipo}
                      </p>
                    </div>
                  </div>

                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                    recordatorio.activo
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}>
                    {recordatorio.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>

                {recordatorio.descripcion && (
                  <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                    {recordatorio.descripcion}
                  </p>
                )}

                <div className="mt-4 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <p className="flex items-center gap-2">
                    <CalendarDays size={16} />
                    {formatearFecha(recordatorio.fecha_evento)}
                  </p>

                  <p className="flex items-center gap-2">
                    <Clock size={16} />
                    Avisos: {recordatorio.dias_anticipacion?.length
                      ? recordatorio.dias_anticipacion
                          .map((dia) => `${dia} ${dia === 1 ? 'día' : 'días'}`)
                          .join(', ')
                      : 'Sin anticipación'}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
                  {automatico ? (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Recordatorio automático del documento
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditar?.(recordatorio)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Pencil size={15} />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => onCambiarEstado?.(recordatorio)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Power size={15} />
                        {recordatorio.activo ? 'Desactivar' : 'Activar'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEliminar?.(recordatorio)}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
                      >
                        <Trash2 size={15} />
                        Eliminar
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ListaRecordatorios;
