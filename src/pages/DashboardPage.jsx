import { useEffect, useState } from 'react';
import {
  FolderOpen,
  CheckSquare,
  Bell,
  Calculator,
  ArrowUpRight,
} from 'lucide-react';

import { listarDocumentos } from '../api/documentos';
import { listarTareas } from '../api/tareas';
import { listarRecordatorios } from '../api/recordatorios';
import { listarCalculos } from '../api/calculadora';

import StatCard from '../components/dashboard/StatCard';
import UpcomingTasks from '../components/dashboard/UpcomingTasks';

function DashboardPage() {
  const [estadisticas, setEstadisticas] = useState({
    documentos: 0,
    tareas: 0,
    recordatorios: 0,
    calculos: 0,
  });

  const [actividades, setActividades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarDashboard() {
      setCargando(true);
      setError('');

      const resultados = await Promise.allSettled([
        listarDocumentos({ limit: 1, offset: 0 }),
        listarTareas({
          estado: 'pendiente',
          limit: 1,
          offset: 0,
        }),
        listarTareas({
          estado: 'en_progreso',
          limit: 1,
          offset: 0,
        }),
        listarRecordatorios({
          activo: true,
          limit: 1,
          offset: 0,
        }),
        listarCalculos({ limit: 1, offset: 0 }),
        listarTareas({ limit: 10, offset: 0, orden: 'fecha_limite' }),
        listarRecordatorios({
          activo: true,
          limit: 10,
          offset: 0,
        }),
      ]);

      const obtenerTotal = (resultado, propiedad) => {
        if (resultado.status !== 'fulfilled') return 0;

        const respuesta = resultado.value;
        return respuesta.paginacion?.total ??
          respuesta[propiedad]?.length ?? 0;
      };

      const documentos = resultados[0];
      const tareasPendientes = resultados[1];
      const tareasEnProgreso = resultados[2];
      const recordatorios = resultados[3];
      const calculos = resultados[4];

      setEstadisticas({
        documentos: obtenerTotal(documentos, 'documentos'),
        tareas:
          obtenerTotal(tareasPendientes, 'tareas') +
          obtenerTotal(tareasEnProgreso, 'tareas'),
        recordatorios: obtenerTotal(recordatorios, 'recordatorios'),
        calculos: obtenerTotal(calculos, 'calculos'),
      });

      const tareasLista =
        resultados[5].status === 'fulfilled'
          ? resultados[5].value.tareas ?? []
          : [];

      const recordatoriosLista =
        resultados[6].status === 'fulfilled'
          ? resultados[6].value.recordatorios ?? []
          : [];

      const tareasActivas = tareasLista
        .filter((tarea) =>
          ['pendiente', 'en_progreso'].includes(tarea.estado)
        )
        .map((tarea) => ({
          id: `tarea-${tarea.id}`,
          titulo: tarea.titulo,
          categoria: 'Tarea',
          fecha: tarea.fecha_limite,
          color: 'bg-blue-500',
        }));

      const recordatoriosActivos = recordatoriosLista
        .filter((recordatorio) => recordatorio.activo)
        .map((recordatorio) => ({
          id: `recordatorio-${recordatorio.id}`,
          titulo: recordatorio.titulo,
          categoria: 'Recordatorio',
          fecha: recordatorio.fecha_evento,
          color: 'bg-violet-500',
        }));

      const listaActividades = [
        ...tareasActivas,
        ...recordatoriosActivos,
      ]
        .filter((actividad) => actividad.fecha)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .slice(0, 5);

      setActividades(listaActividades);

      if (resultados.some((resultado) => resultado.status === 'rejected')) {
        setError('Algunos datos del Dashboard no pudieron cargarse.');
      }

      setCargando(false);
    }

    cargarDashboard();
  }, []);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          TU ESPACIO PERSONAL
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          ¡Bienvenido a MiVida Digital!
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Organiza tus documentos, administra tus actividades y mantén
          toda tu información importante en un solo lugar.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          {error}
        </div>
      )}

      <section>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Resumen general
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Una vista rápida de tu actividad
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Documentos"
            value={cargando ? '...' : estadisticas.documentos}
            description="Archivos almacenados"
            icon={FolderOpen}
            color="emerald"
          />
          <StatCard
            title="Tareas pendientes"
            value={cargando ? '...' : estadisticas.tareas}
            description="Pendientes y en progreso"
            icon={CheckSquare}
            color="blue"
          />
          <StatCard
            title="Recordatorios"
            value={cargando ? '...' : estadisticas.recordatorios}
            description="Recordatorios activos"
            icon={Bell}
            color="violet"
          />
          <StatCard
            title="Consultas fiscales"
            value={cargando ? '...' : estadisticas.calculos}
            description="Cálculos realizados"
            icon={Calculator}
            color="amber"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <UpcomingTasks actividades={actividades} cargando={cargando} />
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-6 text-white shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <FolderOpen size={23} />
          </div>
          <h3 className="mt-5 text-xl font-bold">Todo en un solo lugar</h3>
          <p className="mt-2 text-sm leading-relaxed text-emerald-50">
            Accede a tus documentos personales y mantén organizada
            tu información importante.
          </p>
          <a
            href="/archivos"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            Ver mis documentos <ArrowUpRight size={17} />
          </a>
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
