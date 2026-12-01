import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Tag,
  LoaderCircle,
} from 'lucide-react';

import {
  crearEtiqueta,
  actualizarEtiqueta,
  eliminarEtiqueta,
} from '../../api/etiquetas';

function GestionEtiquetas({ etiquetas = [], onActualizar, onError }) {
  const [nombre, setNombre] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [nombreEdicion, setNombreEdicion] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [errorLocal, setErrorLocal] = useState('');

  async function guardarEtiqueta(evento) {
    evento.preventDefault();

    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      setErrorLocal('Escribe un nombre para la etiqueta.');
      return;
    }

    setProcesando(true);
    setErrorLocal('');

    try {
      await crearEtiqueta(nombreLimpio);
      setNombre('');
      await onActualizar();
    } catch (fallo) {
      setErrorLocal(fallo.message || 'No se pudo crear la etiqueta.');
    } finally {
      setProcesando(false);
    }
  }

  function iniciarEdicion(etiqueta) {
    setEditandoId(etiqueta.id);
    setNombreEdicion(etiqueta.nombre);
    setErrorLocal('');
  }

  async function guardarEdicion(id) {
    const nombreLimpio = nombreEdicion.trim();

    if (!nombreLimpio) {
      setErrorLocal('El nombre no puede estar vacío.');
      return;
    }

    setProcesando(true);
    setErrorLocal('');

    try {
      await actualizarEtiqueta(id, nombreLimpio);
      setEditandoId(null);
      setNombreEdicion('');
      await onActualizar();
    } catch (fallo) {
      setErrorLocal(fallo.message || 'No se pudo actualizar la etiqueta.');
    } finally {
      setProcesando(false);
    }
  }

  async function borrarEtiqueta(etiqueta) {
    const confirmar = window.confirm(
      `¿Eliminar la etiqueta "${etiqueta.nombre}"?`
    );

    if (!confirmar) return;

    setProcesando(true);
    setErrorLocal('');

    try {
      await eliminarEtiqueta(etiqueta.id);
      await onActualizar();
    } catch (fallo) {
      setErrorLocal(fallo.message || 'No se pudo eliminar la etiqueta.');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
          <Tag size={20} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
            Mis etiquetas
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Crea etiquetas para organizar tus documentos.
          </p>
        </div>
      </div>

      <form onSubmit={guardarEtiqueta} className="mb-5 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          maxLength={50}
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          placeholder="Ej. Personal, Importante, Pendiente..."
          disabled={procesando}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
        />

        <button
          type="submit"
          disabled={procesando || !nombre.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {procesando ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Plus size={17} />
          )}
          Crear etiqueta
        </button>
      </form>

      {errorLocal && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorLocal}
        </p>
      )}

      {etiquetas.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          Todavía no tienes etiquetas. Crea una para comenzar.
        </p>
      ) : (
        <div className="space-y-2">
          {etiquetas.map((etiqueta) => (
            <div
              key={etiqueta.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
            >
              {editandoId === etiqueta.id ? (
                <input
                  type="text"
                  maxLength={50}
                  value={nombreEdicion}
                  onChange={(evento) => setNombreEdicion(evento.target.value)}
                  disabled={procesando}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
              ) : (
                <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <Tag size={16} className="text-slate-400" />
                  {etiqueta.nombre}
                </span>
              )}

              <div className="flex items-center gap-2">
                {editandoId === etiqueta.id ? (
                  <>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => guardarEdicion(etiqueta.id)}
                      className="rounded-lg p-2 text-green-600 hover:bg-green-50 disabled:opacity-50 dark:hover:bg-green-950"
                      title="Guardar cambios"
                    >
                      <Check size={18} />
                    </button>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => {
                        setEditandoId(null);
                        setNombreEdicion('');
                      }}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700"
                      title="Cancelar edición"
                    >
                      <X size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => iniciarEdicion(etiqueta)}
                      className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50 dark:hover:bg-blue-950"
                      title="Renombrar etiqueta"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      disabled={procesando}
                      onClick={() => borrarEtiqueta(etiqueta)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950"
                      title="Eliminar etiqueta"
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default GestionEtiquetas;
