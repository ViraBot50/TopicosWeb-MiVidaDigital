import { useState } from 'react';
import { Plus, ClipboardList } from 'lucide-react';

const FORMULARIO_INICIAL = {
  titulo: '',
  descripcion: '',
  prioridad: 'media',
  estado: 'pendiente',
  fecha_limite: '',
};

function FormularioTarea({ onGuardar, guardando }) {
  const [datos, setDatos] = useState(FORMULARIO_INICIAL);

  function cambiarCampo(campo, valor) {
    setDatos((actuales) => ({
      ...actuales,
      [campo]: valor,
    }));
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();

    if (!datos.titulo.trim()) return;

    const exito = await onGuardar({
      ...datos,
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim() || null,
      fecha_limite: datos.fecha_limite || null,
    });

    if (exito) {
      setDatos(FORMULARIO_INICIAL);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400">
          <ClipboardList size={21} />
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Nueva tarea
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organiza tus actividades y pendientes.
          </p>
        </div>
      </div>

      <form onSubmit={enviarFormulario} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Título *
          </label>
          <input
            required
            maxLength={150}
            value={datos.titulo}
            onChange={(e) => cambiarCampo('titulo', e.target.value)}
            placeholder="Ej. Renovar seguro del automóvil"
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Descripción
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            value={datos.descripcion}
            onChange={(e) => cambiarCampo('descripcion', e.target.value)}
            placeholder="Detalles adicionales de la tarea..."
            className="w-full resize-y rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Prioridad
            </label>
            <select
              value={datos.prioridad}
              onChange={(e) => cambiarCampo('prioridad', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
              <option value="urgente">Urgente</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Estado
            </label>
            <select
              value={datos.estado}
              onChange={(e) => cambiarCampo('estado', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            >
              <option value="pendiente">Pendiente</option>
              <option value="en_progreso">En progreso</option>
              <option value="completada">Completada</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Fecha límite
            </label>
            <input
              type="date"
              value={datos.fecha_limite}
              onChange={(e) => cambiarCampo('fecha_limite', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={guardando || !datos.titulo.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            {guardando ? 'Guardando...' : 'Crear tarea'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default FormularioTarea;
