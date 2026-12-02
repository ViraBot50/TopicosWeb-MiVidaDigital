import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ClipboardList,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react';

import {
  listarTareas,
  crearTarea,
  actualizarTarea,
  eliminarTarea,
} from '../api/tareas';

import FormularioTarea from '../components/tareas/FormularioTarea';
import ListaTareas from '../components/tareas/ListaTareas';
import {
  listarDocumentos,
  descargarDocumento,
} from '../api/documentos';

const LIMITE = 10;

const FORMULARIO_VACIO = {
  titulo: '',
  descripcion: '',
  prioridad: 'media',
  estado: 'pendiente',
  fecha_limite: '',
  documento_id: '',
};

function TareasPage() {
  const [tareas, setTareas] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [paginacion, setPaginacion] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [descargandoTareas, setDescargandoTareas] = useState([]);

  const [filtros, setFiltros] = useState({
    q: '',
    estado: '',
    prioridad: '',
    atrasadas: '',
  });

  const [orden, setOrden] = useState('fecha_limite');
  const [offset, setOffset] = useState(0);

  const [tareaEditando, setTareaEditando] = useState(null);
  const [formularioEdicion, setFormularioEdicion] =
    useState(FORMULARIO_VACIO);

  const cargarTareas = useCallback(async (nuevoOffset = offset) => {
    setCargando(true);
    setError('');

    try {
      const respuesta = await listarTareas({
        ...filtros,
        orden,
        limit: LIMITE,
        offset: nuevoOffset,
      });

      setTareas(respuesta.tareas ?? []);
      setPaginacion(respuesta.paginacion ?? {});
      setOffset(nuevoOffset);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las tareas.');
    } finally {
      setCargando(false);
    }
  }, [filtros, orden, offset]);

  useEffect(() => {
    cargarTareas(0);
  }, [filtros, orden]);

  useEffect(() => {
    async function cargarDocumentos() {
      try {
        const respuesta = await listarDocumentos({
          limit: 100,
          offset: 0,
          orden: 'nombre',
        });

        setDocumentos(respuesta.documentos ?? []);
      } catch (err) {
        if (err?.status !== 401) {
          setDocumentos([]);
        }
      }
    }

    cargarDocumentos();
  }, []);

  function actualizarFiltro(campo, valor) {
    setFiltros((actuales) => ({
      ...actuales,
      [campo]: valor,
    }));
    setOffset(0);
  }

  async function guardarNuevaTarea(datos) {
    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      await crearTarea(datos);
      setMensaje('La tarea se creó correctamente.');
      await cargarTareas(0);
      return true;
    } catch (err) {
      setError(err.message || 'No se pudo crear la tarea.');
      return false;
    } finally {
      setGuardando(false);
    }
  }

  function abrirEdicion(tarea) {
    setTareaEditando(tarea);
    setFormularioEdicion({
      titulo: tarea.titulo ?? '',
      descripcion: tarea.descripcion ?? '',
      prioridad: tarea.prioridad ?? 'media',
      estado: tarea.estado ?? 'pendiente',
      fecha_limite: tarea.fecha_limite
        ? tarea.fecha_limite.slice(0, 10)
        : '',
      documento_id: String(
        tarea.documento_id ?? tarea.documento?.id ?? ''
      ),
    });
    setError('');
    setMensaje('');
  }

  async function guardarEdicion(evento) {
    evento.preventDefault();

    if (!formularioEdicion.titulo.trim()) {
      setError('El título de la tarea es obligatorio.');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      await actualizarTarea(tareaEditando.id, {
        titulo: formularioEdicion.titulo.trim(),
        descripcion: formularioEdicion.descripcion.trim() || null,
        prioridad: formularioEdicion.prioridad,
        estado: formularioEdicion.estado,
        fecha_limite: formularioEdicion.fecha_limite || null,
        documento_id: formularioEdicion.documento_id
          ? Number(formularioEdicion.documento_id)
          : null,
      });

      setTareaEditando(null);
      setMensaje('La tarea se actualizó correctamente.');
      await cargarTareas(offset);
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la tarea.');
    } finally {
      setGuardando(false);
    }
  }

  async function descargarDocumentoTarea(tarea) {
    const documentoId = tarea.documento_id ?? tarea.documento?.id;

    if (!documentoId) {
      setError('Esta tarea no tiene un documento relacionado.');
      return;
    }

    if (descargandoTareas.includes(tarea.id)) return;

    setError('');
    setMensaje('');
    setDescargandoTareas((actuales) => [...actuales, tarea.id]);

    try {
      await descargarDocumento(
        documentoId,
        tarea.documento?.nombre
      );

      setMensaje('La descarga del documento comenzó correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo descargar el documento.');
    } finally {
      setDescargandoTareas((actuales) =>
        actuales.filter((id) => id !== tarea.id)
      );
    }
  }

  async function cambiarEstado(tarea) {
    const nuevoEstado =
      tarea.estado === 'completada' ? 'pendiente' : 'completada';

    setError('');
    setMensaje('');

    try {
      await actualizarTarea(tarea.id, { estado: nuevoEstado });
      setMensaje(
        nuevoEstado === 'completada'
          ? 'Tarea marcada como completada.'
          : 'La tarea volvió a estar pendiente.'
      );
      await cargarTareas(offset);
    } catch (err) {
      setError(err.message || 'No se pudo cambiar el estado.');
    }
  }

  async function borrarTarea(tarea) {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar la tarea "${tarea.titulo}"?`
    );

    if (!confirmar) return;

    setError('');
    setMensaje('');

    try {
      await eliminarTarea(tarea.id);
      setMensaje('La tarea se eliminó correctamente.');

      const nuevoOffset =
        tareas.length === 1 && offset >= LIMITE
          ? offset - LIMITE
          : offset;

      await cargarTareas(nuevoOffset);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la tarea.');
    }
  }

  const total = paginacion.total;
  const hayAnterior = offset > 0;
  const haySiguiente =
    total === null || total === undefined
      ? tareas.length === LIMITE
      : offset + LIMITE < total;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
              <ClipboardList size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Mis tareas
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Organiza tus pendientes y lleva el control de tus actividades.
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="flex-1">{error}</p>
          <button onClick={() => setError('')} aria-label="Cerrar error">
            <X size={18} />
          </button>
        </div>
      )}

      {mensaje && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300">
          <span>{mensaje}</span>
          <button onClick={() => setMensaje('')} aria-label="Cerrar mensaje">
            <X size={18} />
          </button>
        </div>
      )}

      <FormularioTarea
        onGuardar={guardarNuevaTarea}
        guardando={guardando}
        documentos={documentos}
      />

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={filtros.q}
              onChange={(e) => actualizarFiltro('q', e.target.value)}
              placeholder="Buscar tarea por título..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={filtros.estado}
            onChange={(e) => actualizarFiltro('estado', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="en_progreso">En progreso</option>
            <option value="completada">Completada</option>
            <option value="cancelada">Cancelada</option>
          </select>

          <select
            value={filtros.prioridad}
            onChange={(e) => actualizarFiltro('prioridad', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Todas las prioridades</option>
            <option value="baja">Baja</option>
            <option value="media">Media</option>
            <option value="alta">Alta</option>
            <option value="urgente">Urgente</option>
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={filtros.atrasadas === 'true'}
              onChange={(e) =>
                actualizarFiltro(
                  'atrasadas',
                  e.target.checked ? 'true' : ''
                )
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Mostrar solo tareas atrasadas
          </label>

          <select
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="fecha_limite">Ordenar por fecha límite</option>
            <option value="recientes">Más recientes</option>
          </select>
        </div>
      </section>

      <ListaTareas
        tareas={tareas}
        cargando={cargando}
        onEditar={abrirEdicion}
        onEliminar={borrarTarea}
        onCambiarEstado={cambiarEstado}
        onDescargarDocumento={descargarDocumentoTarea}
        descargandoTareas={descargandoTareas}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {total !== null && total !== undefined
            ? `${total} tarea${total === 1 ? '' : 's'} en total`
            : `${tareas.length} tareas en esta página`}
        </p>

        <div className="flex items-center gap-2">
          <button
            onClick={() => cargarTareas(Math.max(0, offset - LIMITE))}
            disabled={!hayAnterior || cargando}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft size={17} />
            Anterior
          </button>

          <button
            onClick={() => cargarTareas(offset + LIMITE)}
            disabled={!haySiguiente || cargando}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Siguiente
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {tareaEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Editar tarea
              </h2>
              <button
                onClick={() => setTareaEditando(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Cerrar edición"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarEdicion} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Título
                </label>
                <input
                  required
                  maxLength={150}
                  value={formularioEdicion.titulo}
                  onChange={(e) =>
                    setFormularioEdicion({
                      ...formularioEdicion,
                      titulo: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={formularioEdicion.descripcion}
                  onChange={(e) =>
                    setFormularioEdicion({
                      ...formularioEdicion,
                      descripcion: e.target.value,
                    })
                  }
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Prioridad
                  </label>
                  <select
                    value={formularioEdicion.prioridad}
                    onChange={(e) =>
                      setFormularioEdicion({
                        ...formularioEdicion,
                        prioridad: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Estado
                  </label>
                  <select
                    value={formularioEdicion.estado}
                    onChange={(e) =>
                      setFormularioEdicion({
                        ...formularioEdicion,
                        estado: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="en_progreso">En progreso</option>
                    <option value="completada">Completada</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Fecha límite
                </label>
                <input
                  type="date"
                  value={formularioEdicion.fecha_limite}
                  onChange={(e) =>
                    setFormularioEdicion({
                      ...formularioEdicion,
                      fecha_limite: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Documento relacionado
                </label>
                <select
                  value={formularioEdicion.documento_id}
                  onChange={(e) =>
                    setFormularioEdicion({
                      ...formularioEdicion,
                      documento_id: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Sin documento relacionado</option>
                  {documentos.map((documento) => (
                    <option key={documento.id} value={documento.id}>
                      {documento.nombre}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Puedes cambiar el documento o quitar la relación.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTareaEditando(null)}
                  disabled={guardando}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {guardando && <LoaderCircle size={16} className="animate-spin" />}
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TareasPage;
