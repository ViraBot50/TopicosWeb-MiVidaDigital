import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Bell, X } from 'lucide-react';

import {
  listarRecordatorios,
  crearRecordatorio,
  actualizarRecordatorio,
  eliminarRecordatorio,
} from '../api/recordatorios';

import FormularioRecordatorio from '../components/recordatorios/FormularioRecordatorio';
import ListaRecordatorios from '../components/recordatorios/ListaRecordatorios';

const LIMITE = 20;

function RecordatoriosPage() {
  const [recordatorios, setRecordatorios] = useState([]);
  const [paginacion, setPaginacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [filtros, setFiltros] = useState({
    tipo: '',
    activo: '',
    desde: '',
    hasta: '',
  });
  const [offset, setOffset] = useState(0);
  const [editando, setEditando] = useState(null);
  const [datosEdicion, setDatosEdicion] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'personal',
    fecha_evento: '',
    dias_anticipacion: [30, 7, 1],
  });

  const cargarRecordatorios = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const respuesta = await listarRecordatorios({
        ...filtros,
        limit: LIMITE,
        offset,
      });

      setRecordatorios(respuesta.recordatorios || []);
      setPaginacion(respuesta.paginacion || null);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los recordatorios.');
    } finally {
      setCargando(false);
    }
  }, [filtros, offset]);

  useEffect(() => {
    cargarRecordatorios();
  }, [cargarRecordatorios]);

  async function guardarRecordatorio(datos) {
    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      await crearRecordatorio(datos);
      setMensaje('El recordatorio se creó correctamente.');
      setOffset(0);

      // Actualiza la lista con el nuevo registro.
      const respuesta = await listarRecordatorios({
        ...filtros,
        limit: LIMITE,
        offset: 0,
      });

      setRecordatorios(respuesta.recordatorios || []);
      setPaginacion(respuesta.paginacion || null);

      return true;
    } catch (err) {
      setError(err.message || 'No se pudo crear el recordatorio.');
      return false;
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(recordatorio) {
    const nuevoEstado = !recordatorio.activo;

    try {
      await actualizarRecordatorio(recordatorio.id, {
        activo: nuevoEstado,
      });

      setMensaje(
        nuevoEstado
          ? 'Recordatorio activado correctamente.'
          : 'Recordatorio desactivado correctamente.'
      );

      await cargarRecordatorios();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el recordatorio.');
    }
  }

  async function borrarRecordatorio(recordatorio) {
    const confirmar = window.confirm(
      `¿Deseas eliminar el recordatorio "${recordatorio.titulo}"?`
    );

    if (!confirmar) return;

    try {
      await eliminarRecordatorio(recordatorio.id);
      setMensaje('Recordatorio eliminado correctamente.');
      await cargarRecordatorios();
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el recordatorio.');
    }
  }

  function abrirEdicion(recordatorio) {
    setEditando(recordatorio);
    setDatosEdicion({
      titulo: recordatorio.titulo || '',
      descripcion: recordatorio.descripcion || '',
      tipo: recordatorio.tipo || 'personal',
      fecha_evento: recordatorio.fecha_evento || '',
      dias_anticipacion: recordatorio.dias_anticipacion || [30, 7, 1],
    });
  }

  function cambiarDiaEdicion(dia) {
    setDatosEdicion((actuales) => ({
      ...actuales,
      dias_anticipacion: actuales.dias_anticipacion.includes(dia)
        ? actuales.dias_anticipacion.filter((item) => item !== dia)
        : [...actuales.dias_anticipacion, dia],
    }));
  }

  async function guardarEdicion(evento) {
    evento.preventDefault();

    if (!datosEdicion.titulo.trim()) {
      setError('El título es obligatorio.');
      return;
    }

    if (!datosEdicion.fecha_evento) {
      setError('La fecha del evento es obligatoria.');
      return;
    }

    if (datosEdicion.dias_anticipacion.length === 0) {
      setError('Selecciona al menos un aviso de anticipación.');
      return;
    }

    try {
      await actualizarRecordatorio(editando.id, {
        ...datosEdicion,
        titulo: datosEdicion.titulo.trim(),
        descripcion: datosEdicion.descripcion.trim(),
      });

      setEditando(null);
      setMensaje('Recordatorio actualizado correctamente.');
      setError('');
      await cargarRecordatorios();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el recordatorio.');
    }
  }

  function cambiarFiltro(campo, valor) {
    setFiltros((actuales) => ({
      ...actuales,
      [campo]: valor,
    }));
    setOffset(0);
  }

  const total = paginacion?.total ?? recordatorios.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Bell size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Recordatorios
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Organiza tus pagos, trámites y fechas importantes.
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          {mensaje}
        </div>
      )}

      <FormularioRecordatorio
        onGuardar={guardarRecordatorio}
        guardando={guardando}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Filtrar recordatorios
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Encuentra tus avisos por tipo, estado o fecha.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filtros.tipo}
            onChange={(e) => cambiarFiltro('tipo', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          >
            <option value="">Todos los tipos</option>
            <option value="personal">Personal</option>
            <option value="pago">Pago</option>
            <option value="tramite">Trámite</option>
            <option value="otro">Otro</option>
            <option value="vencimiento_documento">Vencimiento de documento</option>
          </select>

          <select
            value={filtros.activo}
            onChange={(e) => cambiarFiltro('activo', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          >
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>

          <input
            type="date"
            aria-label="Fecha desde"
            value={filtros.desde}
            onChange={(e) => cambiarFiltro('desde', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />

          <input
            type="date"
            aria-label="Fecha hasta"
            value={filtros.hasta}
            onChange={(e) => cambiarFiltro('hasta', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </section>

      <ListaRecordatorios
        recordatorios={recordatorios}
        cargando={cargando}
        onEditar={abrirEdicion}
        onEliminar={borrarRecordatorio}
        onCambiarEstado={cambiarEstado}
      />

      {paginacion && total > LIMITE && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Mostrando {offset + 1}–{Math.min(offset + recordatorios.length, total)} de {total}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || cargando}
              onClick={() => setOffset((actual) => Math.max(0, actual - LIMITE))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40 dark:border-slate-600"
            >
              Anterior
            </button>

            <button
              type="button"
              disabled={offset + LIMITE >= total || cargando}
              onClick={() => setOffset((actual) => actual + LIMITE)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40 dark:border-slate-600"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      {editando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Editar recordatorio
              </h2>

              <button
                type="button"
                onClick={() => setEditando(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarEdicion} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Título
                </label>
                <input
                  required
                  maxLength={150}
                  value={datosEdicion.titulo}
                  onChange={(e) => setDatosEdicion({ ...datosEdicion, titulo: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={datosEdicion.descripcion}
                  onChange={(e) => setDatosEdicion({ ...datosEdicion, descripcion: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Tipo
                  </label>
                  <select
                    value={datosEdicion.tipo}
                    onChange={(e) => setDatosEdicion({ ...datosEdicion, tipo: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="personal">Personal</option>
                    <option value="pago">Pago</option>
                    <option value="tramite">Trámite</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Fecha del evento
                  </label>
                  <input
                    type="date"
                    required
                    value={datosEdicion.fecha_evento}
                    onChange={(e) => setDatosEdicion({ ...datosEdicion, fecha_evento: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Avisos de anticipación
                </p>

                <div className="flex flex-wrap gap-3">
                  {[30, 7, 1].map((dia) => (
                    <label key={dia} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={datosEdicion.dias_anticipacion.includes(dia)}
                        onChange={() => cambiarDiaEdicion(dia)}
                        className="accent-emerald-600"
                      />
                      {dia} {dia === 1 ? 'día' : 'días'} antes
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditando(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-600 dark:text-white"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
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

export default RecordatoriosPage;
