import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Inbox,
  AlertCircle,
} from 'lucide-react';

import {
  listarNotificaciones,
  marcarNotificacionLeida,
  marcarTodasLeidas,
} from '../api/notificaciones';

const LIMITE = 20;

function NotificacionesPage() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [paginacion, setPaginacion] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [offset, setOffset] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarNotificaciones = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const respuesta = await listarNotificaciones({
        no_leidas: filtro,
        limit: LIMITE,
        offset,
      });

      setNotificaciones(respuesta.notificaciones || []);
      setPaginacion(respuesta.paginacion || null);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las notificaciones.');
    } finally {
      setCargando(false);
    }
  }, [filtro, offset]);

  useEffect(() => {
    cargarNotificaciones();
  }, [cargarNotificaciones]);

  async function marcarComoLeida(id) {
    try {
      await marcarNotificacionLeida(id);
      setMensaje('Notificación marcada como leída.');
      await cargarNotificaciones();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la notificación.');
    }
  }

  async function marcarTodasComoLeidas() {
    setProcesando(true);
    setError('');
    setMensaje('');

    try {
      await marcarTodasLeidas();
      setMensaje('Todas las notificaciones se marcaron como leídas.');
      await cargarNotificaciones();
    } catch (err) {
      setError(err.message || 'No se pudieron marcar todas como leídas.');
    } finally {
      setProcesando(false);
    }
  }

  function cambiarFiltro(valor) {
    setFiltro(valor);
    setOffset(0);
    setMensaje('');
  }

  const total = paginacion?.total ?? notificaciones.length;

  function formatearFecha(fecha) {
    if (!fecha) return 'Fecha no disponible';

    return new Date(fecha).toLocaleString('es-MX', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Bell size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Notificaciones
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Consulta los avisos y mantente al día con tus fechas importantes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={marcarTodasComoLeidas}
          disabled={procesando || notificaciones.length === 0}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck size={17} />
          Marcar todas como leídas
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          {mensaje}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cambiarFiltro('')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filtro === ''
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
            }`}
          >
            Todas
          </button>

          <button
            type="button"
            onClick={() => cambiarFiltro('true')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filtro === 'true'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
            }`}
          >
            No leídas
          </button>
        </div>
      </section>

      <section className="space-y-3">
        {cargando ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-800">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Cargando notificaciones...
            </p>
          </div>
        ) : notificaciones.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-800">
            <Inbox size={42} className="mx-auto mb-3 text-slate-400" />
            <h2 className="font-semibold text-slate-800 dark:text-white">
              No hay notificaciones
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {filtro === 'true'
                ? 'No tienes notificaciones pendientes de leer.'
                : 'Cuando recibas avisos, aparecerán aquí.'}
            </p>
          </div>
        ) : (
          notificaciones.map((notificacion) => {
            const leida = Boolean(notificacion.leida_en);

            return (
              <article
                key={notificacion.id}
                className={`rounded-2xl border p-5 transition ${
                  leida
                    ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                    : 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20'
                }`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="flex gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      leida
                        ? 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                    }`}>
                      <Bell size={20} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900 dark:text-white">
                          {notificacion.titulo}
                        </h2>

                        {!leida && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                            Nueva
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {notificacion.mensaje}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {formatearFecha(
                            notificacion.fecha_enviada ||
                            notificacion.fecha_programada
                          )}
                        </span>

                        {notificacion.dias_antes !== null &&
                          notificacion.dias_antes !== undefined && (
                            <span>
                              {notificacion.dias_antes === 0
                                ? 'Aviso del día del evento'
                                : `${notificacion.dias_antes} días de anticipación`}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  {!leida && (
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => marcarComoLeida(notificacion.id)}
                        className="flex items-center gap-2 rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950"
                      >
                        <Check size={16} />
                        Marcar como leída
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {paginacion && total > LIMITE && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Mostrando {offset + 1}–{Math.min(offset + notificaciones.length, total)} de {total}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || cargando}
              onClick={() => setOffset((actual) => Math.max(0, actual - LIMITE))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40 dark:border-slate-600 dark:text-white"
            >
              Anterior
            </button>

            <button
              type="button"
              disabled={offset + LIMITE >= total || cargando}
              onClick={() => setOffset((actual) => actual + LIMITE)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40 dark:border-slate-600 dark:text-white"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificacionesPage;
