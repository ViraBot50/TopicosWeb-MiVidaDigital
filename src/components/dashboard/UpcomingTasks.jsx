import { CalendarDays, Clock3 } from 'lucide-react';

function formatoFecha(fecha) {
  if (!fecha) return '';

  const [anio, mes, dia] = fecha.split('T')[0].split('-').map(Number);
  const fechaActividad = new Date(anio, mes - 1, dia);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const manana = new Date(hoy);
  manana.setDate(manana.getDate() + 1);

  if (fechaActividad.getTime() === hoy.getTime()) return 'Hoy';
  if (fechaActividad.getTime() === manana.getTime()) return 'Mañana';

  return fechaActividad.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function UpcomingTasks({ actividades = [], cargando = false }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Próximas actividades
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Mantente al día con tus pendientes
          </p>
        </div>

        <CalendarDays
          className="text-emerald-600 dark:text-emerald-400"
          size={21}
        />
      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500 dark:text-slate-400">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
          Cargando actividades...
        </div>
      ) : actividades.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarDays
            size={30}
            className="mx-auto text-slate-300 dark:text-slate-600"
          />
          <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            No tienes actividades próximas
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tus tareas y recordatorios aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {actividades.map((actividad) => (
            <div key={actividad.id} className="flex items-start gap-4">
              <div
                className={`mt-1 h-10 w-1 rounded-full ${actividad.color}`}
              />

              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {actividad.titulo}
                </h4>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {actividad.categoria}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <CalendarDays size={13} />
                    {formatoFecha(actividad.fecha)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default UpcomingTasks;
