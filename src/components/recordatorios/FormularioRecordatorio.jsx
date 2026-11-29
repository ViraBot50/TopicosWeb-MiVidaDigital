import { useState } from 'react';
import { BellPlus } from 'lucide-react';

const DIAS_DISPONIBLES = [30, 7, 1];

function FormularioRecordatorio({ onGuardar, guardando = false }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipo, setTipo] = useState('personal');
  const [fechaEvento, setFechaEvento] = useState('');
  const [diasAnticipacion, setDiasAnticipacion] = useState([30, 7, 1]);
  const [error, setError] = useState('');

  function cambiarDia(dia) {
    setDiasAnticipacion((actuales) =>
      actuales.includes(dia)
        ? actuales.filter((item) => item !== dia)
        : [...actuales, dia]
    );
  }

  function limpiarFormulario() {
    setTitulo('');
    setDescripcion('');
    setTipo('personal');
    setFechaEvento('');
    setDiasAnticipacion([30, 7, 1]);
    setError('');
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError('');

    if (!titulo.trim()) {
      setError('Escribe un título para el recordatorio.');
      return;
    }

    if (!fechaEvento) {
      setError('Selecciona la fecha del evento.');
      return;
    }

    if (diasAnticipacion.length === 0) {
      setError('Selecciona al menos un día de anticipación.');
      return;
    }

    try {
      const resultado = await onGuardar({
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        tipo,
        fecha_evento: fechaEvento,
        dias_anticipacion: diasAnticipacion,
      });

      if (resultado) limpiarFormulario();
    } catch {
      setError('No se pudo guardar el recordatorio.');
    }
  }

  const clasesInput =
    'w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <BellPlus size={22} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Crear recordatorio
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Programa avisos para tus próximas actividades.
          </p>
        </div>
      </div>

      <form onSubmit={enviar} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Título *
          </label>
          <input
            type="text"
            maxLength={150}
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej. Realizar pago de servicio"
            disabled={guardando}
            className={clasesInput}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Descripción
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Detalles adicionales..."
            disabled={guardando}
            className={clasesInput}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Tipo de recordatorio *
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              disabled={guardando}
              className={clasesInput}
            >
              <option value="personal">Personal</option>
              <option value="pago">Pago</option>
              <option value="tramite">Trámite</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Fecha del evento *
            </label>
            <input
              type="date"
              required
              value={fechaEvento}
              onChange={(e) => setFechaEvento(e.target.value)}
              disabled={guardando}
              className={clasesInput}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            Avisarme con anticipación
          </p>

          <div className="flex flex-wrap gap-3">
            {DIAS_DISPONIBLES.map((dia) => (
              <label
                key={dia}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 dark:border-slate-600 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={diasAnticipacion.includes(dia)}
                  onChange={() => cambiarDia(dia)}
                  disabled={guardando}
                  className="accent-emerald-600"
                />
                {dia} {dia === 1 ? 'día' : 'días'} antes
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={guardando}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Guardar recordatorio'}
        </button>
      </form>
    </section>
  );
}

export default FormularioRecordatorio;
