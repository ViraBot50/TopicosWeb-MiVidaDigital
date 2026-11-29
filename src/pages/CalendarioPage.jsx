import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  FileText,
  Bell,
  CheckSquare,
  RefreshCw,
} from 'lucide-react';

import { listarEventosCalendario } from '../api/calendario';

const nombresMeses = [
  'Enero', 'Febrero', 'Marzo', 'Abril',
  'Mayo', 'Junio', 'Julio', 'Agosto',
  'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function fechaClave(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function fechaDesdeClave(clave) {
  return new Date(`${clave}T00:00:00`);
}

function obtenerFechaEvento(evento) {
  return String(evento.fecha || '').slice(0, 10);
}

function obtenerEstiloEvento(origen) {
  switch (origen) {
    case 'documento':
      return {
        color: 'bg-blue-500',
        texto: 'text-blue-700 dark:text-blue-300',
        icono: FileText,
        etiqueta: 'Documento',
      };
    case 'recordatorio':
      return {
        color: 'bg-violet-500',
        texto: 'text-violet-700 dark:text-violet-300',
        icono: Bell,
        etiqueta: 'Recordatorio',
      };
    case 'tarea':
      return {
        color: 'bg-emerald-500',
        texto: 'text-emerald-700 dark:text-emerald-300',
        icono: CheckSquare,
        etiqueta: 'Tarea',
      };
    default:
      return {
        color: 'bg-slate-500',
        texto: 'text-slate-700 dark:text-slate-300',
        icono: CalendarDays,
        etiqueta: 'Evento',
      };
  }
}

function CalendarioPage() {
  const [mesActual, setMesActual] = useState(() => {
    const hoy = new Date();
    return new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  });

  const [fechaSeleccionada, setFechaSeleccionada] = useState(fechaClave(new Date()));
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const anio = mesActual.getFullYear();
  const mes = mesActual.getMonth();

  useEffect(() => {
    let activo = true;

    async function cargarEventos() {
      setCargando(true);
      setError('');

      const desde = fechaClave(new Date(anio, mes, 1));
      const hasta = fechaClave(new Date(anio, mes + 1, 0));

      try {
        const respuesta = await listarEventosCalendario(desde, hasta);

        if (activo) {
          setEventos(Array.isArray(respuesta.eventos) ? respuesta.eventos : []);
        }
      } catch (err) {
        if (activo) {
          setError(err.message || 'No se pudieron cargar los eventos.');
          setEventos([]);
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarEventos();

    return () => {
      activo = false;
    };
  }, [anio, mes]);

  const diasCalendario = useMemo(() => {
    const primerDia = new Date(anio, mes, 1);
    const desplazamiento = (primerDia.getDay() + 6) % 7;
    const inicio = new Date(anio, mes, 1 - desplazamiento);

    return Array.from({ length: 42 }, (_, indice) => {
      const fecha = new Date(inicio);
      fecha.setDate(inicio.getDate() + indice);

      return {
        fecha,
        clave: fechaClave(fecha),
        perteneceAlMes: fecha.getMonth() === mes,
      };
    });
  }, [anio, mes]);

  const eventosDelDia = useMemo(
    () => eventos.filter(
      (evento) => obtenerFechaEvento(evento) === fechaSeleccionada,
    ),
    [eventos, fechaSeleccionada],
  );

  const eventosPorFecha = useMemo(() => {
    const agrupados = {};

    eventos.forEach((evento) => {
      const clave = obtenerFechaEvento(evento);
      if (!agrupados[clave]) agrupados[clave] = [];
      agrupados[clave].push(evento);
    });

    return agrupados;
  }, [eventos]);

  function cambiarMes(direccion) {
    setMesActual(new Date(anio, mes + direccion, 1));
  }

  function seleccionarHoy() {
    const hoy = new Date();
    setMesActual(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    setFechaSeleccionada(fechaClave(hoy));
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          ORGANIZACIÓN PERSONAL
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Calendario
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Consulta tus vencimientos, recordatorios y actividades.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {nombresMeses[mes]} {anio}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {eventos.length} eventos en este mes
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={seleccionarHoy}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Hoy
            </button>

            <button
              onClick={() => cambiarMes(-1)}
              aria-label="Mes anterior"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              onClick={() => cambiarMes(1)}
              aria-label="Mes siguiente"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div className="mb-3 grid grid-cols-7 gap-1">
          {diasSemana.map((dia) => (
            <div
              key={dia}
              className="py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              {dia}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {diasCalendario.map((dia) => {
            const esHoy = dia.clave === fechaClave(new Date());
            const seleccionado = dia.clave === fechaSeleccionada;
            const eventosDia = eventosPorFecha[dia.clave] || [];

            return (
              <button
                key={dia.clave}
                onClick={() => setFechaSeleccionada(dia.clave)}
                className={`relative flex min-h-16 flex-col items-center rounded-xl border p-2 transition-colors sm:min-h-20 ${
                  seleccionado
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-900'
                } ${!dia.perteneceAlMes ? 'opacity-35' : ''}`}
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                  esHoy
                    ? 'bg-emerald-600 font-bold text-white'
                    : seleccionado
                      ? 'font-bold text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-300'
                }`}>
                  {dia.fecha.getDate()}
                </span>

                <div className="mt-2 flex min-h-2 flex-wrap justify-center gap-1">
                  {eventosDia.slice(0, 4).map((evento, indice) => (
                    <span
                      key={`${evento.origen_id || evento.titulo}-${indice}`}
                      className={`h-1.5 w-1.5 rounded-full ${obtenerEstiloEvento(evento.origen).color}`}
                    />
                  ))}
                </div>

                {eventosDia.length > 4 && (
                  <span className="mt-1 text-[9px] text-slate-500">
                    +{eventosDia.length - 4}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          {['documento', 'recordatorio', 'tarea'].map((origen) => {
            const estilo = obtenerEstiloEvento(origen);
            return (
              <div key={origen} className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className={`h-2.5 w-2.5 rounded-full ${estilo.color}`} />
                {estilo.etiqueta}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Actividades del día
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {fechaDesdeClave(fechaSeleccionada).toLocaleDateString('es-MX', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          {cargando && (
            <RefreshCw className="animate-spin text-emerald-600" size={19} />
          )}
        </div>

        {error ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </p>
        ) : cargando ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Cargando eventos...
          </p>
        ) : eventosDelDia.length === 0 ? (
          <div className="py-8 text-center">
            <CalendarDays className="mx-auto text-slate-300 dark:text-slate-700" size={34} />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              No hay actividades para este día
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Selecciona otra fecha para consultar sus eventos.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {eventosDelDia.map((evento, indice) => {
              const estilo = obtenerEstiloEvento(evento.origen);
              const Icono = estilo.icono;

              return (
                <article
                  key={`${evento.origen_id || evento.titulo}-${indice}`}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className={`rounded-xl p-2 ${estilo.color} bg-opacity-10`}>
                    <Icono size={19} className={estilo.texto} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {evento.titulo || 'Evento sin título'}
                    </h3>

                    <p className={`mt-1 text-xs font-medium ${estilo.texto}`}>
                      {estilo.etiqueta}
                    </p>

                    {evento.estado && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Estado: {evento.estado}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default CalendarioPage;
