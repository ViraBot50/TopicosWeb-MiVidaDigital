import { useEffect, useState } from 'react';
import { Save, X, Wallet } from 'lucide-react';

const fechaHoy = () => {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
};

const formularioInicial = {
  tipo: 'ingreso',
  concepto: '',
  monto: '',
  fecha: fechaHoy(),
  descripcion: '',
  categoria_id: '',
  metodo_pago: '',
  es_recurrente: false,
  documento_id: '',
};

function FormularioMovimiento({
  categorias,
  movimiento,
  onGuardar,
  onCancelar,
  guardando,
  documentos = [],
 cargandoDocumentos = false,
}) {
  const [formulario, setFormulario] = useState(formularioInicial);

  useEffect(() => {
    if (movimiento) {
      setFormulario({
        tipo: movimiento.tipo || 'ingreso',
        concepto: movimiento.concepto || '',
        monto: movimiento.monto ?? '',
        fecha: movimiento.fecha || fechaHoy(),
        descripcion: movimiento.descripcion || '',
        categoria_id: movimiento.categoria_id
          ? String(movimiento.categoria_id)
          : '',
        metodo_pago: movimiento.metodo_pago || '',
        es_recurrente: Boolean(movimiento.es_recurrente),
        documento_id: movimiento.documento_id
        ? String(movimiento.documento_id)
        : '',
      });
    } else {
      setFormulario(formularioInicial);
    }
  }, [movimiento]);

  const categoriasDisponibles = categorias.filter(
    (categoria) =>
      categoria.tipo === formulario.tipo && categoria.activa
  );

  function cambiarCampo(campo, valor) {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function cambiarTipo(tipo) {
    setFormulario((anterior) => ({
      ...anterior,
      tipo,
      categoria_id: '',
    }));
  }

  async function enviar(evento) {
    evento.preventDefault();

    const datos = {
      tipo: formulario.tipo,
      concepto: formulario.concepto.trim(),
      monto: Number(formulario.monto),
      fecha: formulario.fecha,
      descripcion: formulario.descripcion.trim() || null,
      categoria_id: formulario.categoria_id
        ? Number(formulario.categoria_id)
        : null,
      metodo_pago: formulario.metodo_pago || null,
      es_recurrente: formulario.es_recurrente,
      documento_id: formulario.documento_id
      ? Number(formulario.documento_id)
      : null,
    };

    const correcto = await onGuardar(datos);

    if (correcto && !movimiento) {
      setFormulario({
        ...formularioInicial,
        fecha: fechaHoy(),
      });
    }
  }

  const clasesInput =
    'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white';

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet size={21} className="text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {movimiento ? 'Editar movimiento' : 'Nuevo movimiento'}
          </h2>
        </div>

        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Cerrar formulario"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Tipo de movimiento
        </label>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => cambiarTipo('ingreso')}
            className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
              formulario.tipo === 'ingreso'
                ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400'
                : 'border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-300'
            }`}
          >
            Ingreso
          </button>

          <button
            type="button"
            onClick={() => cambiarTipo('gasto')}
            className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
              formulario.tipo === 'gasto'
                ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400'
                : 'border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-300'
            }`}
          >
            Gasto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Concepto *
          </label>

          <input
            required
            maxLength={150}
            value={formulario.concepto}
            onChange={(e) => cambiarCampo('concepto', e.target.value)}
            placeholder="Ej. Nómina, supermercado, transporte..."
            className={clasesInput}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Monto (MXN) *
          </label>

          <input
            required
            type="number"
            min="0.01"
            max="999999999999.99"
            step="0.01"
            value={formulario.monto}
            onChange={(e) => cambiarCampo('monto', e.target.value)}
            placeholder="0.00"
            className={clasesInput}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Fecha *
          </label>

          <input
            required
            type="date"
            value={formulario.fecha}
            onChange={(e) => cambiarCampo('fecha', e.target.value)}
            className={clasesInput}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Categoría
          </label>

          <select
            value={formulario.categoria_id}
            onChange={(e) => cambiarCampo('categoria_id', e.target.value)}
            className={clasesInput}
          >
            <option value="">Sin categoría</option>

            {categoriasDisponibles.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>

          {categoriasDisponibles.length === 0 && (
            <p className="mt-1 text-xs text-gray-500">
              No hay categorías disponibles para este tipo.
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Método de pago
          </label>

          <select
            value={formulario.metodo_pago}
            onChange={(e) => cambiarCampo('metodo_pago', e.target.value)}
            className={clasesInput}
          >
            <option value="">Sin especificar</option>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta_credito">Tarjeta de crédito</option>
            <option value="tarjeta_debito">Tarjeta de débito</option>
            <option value="deposito">Depósito</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Documento de respaldo (opcional)
            </label>

            <select
              value={formulario.documento_id}
              onChange={(e) => cambiarCampo('documento_id', e.target.value)}
              disabled={cargandoDocumentos}
              className={clasesInput}
            >
              <option value="">
                Sin documento de respaldo
              </option>

              {documentos.map((documento) => (
                <option key={documento.id} value={documento.id}>
                  {documento.nombre}
                </option>
              ))}
            </select>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Selecciona un documento que ya tengas guardado en tu Bóveda Digital.
            </p>

            {!cargandoDocumentos && documentos.length === 0 && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                No tienes documentos disponibles. Puedes registrar el movimiento sin comprobante.
              </p>
            )}

            {cargandoDocumentos && (
              <p className="mt-1 text-xs text-gray-500">
                Cargando documentos...
              </p>
            )}
          </div>

          
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Descripción
          </label>

          <textarea
            rows={3}
            maxLength={1000}
            value={formulario.descripcion}
            onChange={(e) => cambiarCampo('descripcion', e.target.value)}
            placeholder="Detalles adicionales del movimiento..."
            className={clasesInput}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={formulario.es_recurrente}
              onChange={(e) =>
                cambiarCampo('es_recurrente', e.target.checked)
              }
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            Este movimiento es recurrente
          </label>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Cancelar
          </button>
        )}

        <button
          type="submit"
          disabled={guardando}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={17} />
          {guardando
            ? 'Guardando...'
            : movimiento
              ? 'Actualizar movimiento'
              : 'Registrar movimiento'}
        </button>
      </div>
    </form>
  );
}

export default FormularioMovimiento;
