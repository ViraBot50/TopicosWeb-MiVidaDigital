import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Pencil,
  Trash2,
  Circle,
  LoaderCircle,
  ClipboardList,
  Download,
} from 'lucide-react';

const PRIORIDADES = {
  baja: {
    texto: 'Baja',
    clase: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  },
  media: {
    texto: 'Media',
    clase: 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  },
  alta: {
    texto: 'Alta',
    clase: 'bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300',
  },
  urgente: {
    texto: 'Urgente',
    clase: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300',
  },
};

const ESTADOS = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

function formatearFecha(fecha) {
  if (!fecha) return 'Sin fecha límite';

  const [anio, mes, dia] = fecha.split('-').map(Number);

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(anio, mes - 1, dia));
}

function ListaTareas({
  tareas,
  cargando,
  onEditar,
  onEliminar,
  onCambiarEstado,
  onDescargarDocumento,
  descargandoTareas = [],
}) {
  if (cargando) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 dark:border-slate-700 dark:bg-slate-800">
        <LoaderCircle className="animate-spin text-indigo-600" size={28} />
        <span className="ml-3 text-sm text-slate-500 dark:text-slate-400">
          Cargando tareas...
        </span>
      </div>
    );
  }

  if (tareas.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-800">
        <ClipboardList size={38} className="mx-auto mb-3 text-slate-400" />
        <h3 className="font-semibold text-slate-800 dark:text-white">
          No hay tareas registradas
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Crea una tarea para comenzar a organizar tus actividades.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-3">
      {tareas.map((tarea) => {
        const prioridad = PRIORIDADES[tarea.prioridad] || PRIORIDADES.media;
        const completada = tarea.estado === 'completada';

        return (
          <article
            key={tarea.id}
            className={`rounded-2xl border bg-white p-5 transition dark:bg-slate-800 ${
              tarea.atrasada
                ? 'border-red-200 dark:border-red-900'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 gap-3">
                <button
                  type="button"
                  onClick={() => onCambiarEstado(tarea)}
                  disabled={tarea.estado === 'cancelada'}
                  title={
                    completada
                      ? 'Marcar como pendiente'
                      : 'Marcar como completada'
                  }
                  className="mt-0.5 shrink-0 text-slate-400 transition hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-indigo-400"
                >
                  {completada ? (
                    <CheckCircle2
                      size={23}
                      className="text-emerald-600"
                    />
                  ) : (
                    <Circle size={23} />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`font-semibold ${
                        completada
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tarea.titulo}
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${prioridad.clase}`}
                    >
                      {prioridad.texto}
                    </span>

                    {tarea.atrasada && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
                        <AlertTriangle size={13} />
                        Atrasada
                      </span>
                    )}
                  </div>

                  {tarea.descripcion && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-400">
                      {tarea.descripcion}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={14} />
                      {ESTADOS[tarea.estado] || tarea.estado}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={14} />
                      {formatearFecha(tarea.fecha_limite)}
                    </span>
                  </div>

                  {tarea.documento && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <p className="text-xs text-indigo-600 dark:text-indigo-400">
                        Documento relacionado: {tarea.documento.nombre}
                      </p>
                      <button
                        type="button"
                        onClick={() => onDescargarDocumento(tarea)}
                        disabled={descargandoTareas.includes(tarea.id)}
                        title={
                          descargandoTareas.includes(tarea.id)
                            ? 'Descargando documento'
                            : 'Descargar documento relacionado'
                        }
                        aria-label={
                          descargandoTareas.includes(tarea.id)
                            ? `Descargando ${tarea.documento.nombre}`
                            : `Descargar ${tarea.documento.nombre}`
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60 dark:border-indigo-500/30 dark:text-indigo-300 dark:hover:bg-indigo-500/10"
                      >
                        {descargandoTareas.includes(tarea.id) ? (
                          <>
                            <LoaderCircle size={14} className="animate-spin" />
                            Descargando...
                          </>
                        ) : (
                          <>
                            <Download size={14} />
                            Descargar
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => onEditar(tarea)}
                  title="Editar tarea"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-indigo-400"
                >
                  <Pencil size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => onEliminar(tarea)}
                  title="Eliminar tarea"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:border-slate-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default ListaTareas;
