import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  CalendarDays,
  RefreshCw,
  Save,
  AlertCircle,
  Eye,
  Trash2,
  Download,
} from 'lucide-react';

import {
  listarReglasImpuestos,
  simularCalculo,
  guardarCalculo,
  listarCalculos,
  obtenerCalculo,
  eliminarCalculo,
  exportarCalculos,
} from '../api/calculadora';

import ResultadoCalculo from '../components/calculadora/ResultadoCalculo';
import HistorialCalculos from '../components/calculadora/HistorialCalculos';

function formatoMoneda(valor) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor) || 0);
}

function CalculadoraPage() {
  const fechaActual = new Date();

  const [reglas, setReglas] = useState([]);
  const [reglaId, setReglaId] = useState('');
  const [periodo, setPeriodo] = useState('mensual');
  const [anio, setAnio] = useState(fechaActual.getFullYear());
  const [mes, setMes] = useState(fechaActual.getMonth() + 1);

  const [resultado, setResultado] = useState(null);
  const [aviso, setAviso] = useState('');
  const [cargandoReglas, setCargandoReglas] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [calculos, setCalculos] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [paginacionHistorial, setPaginacionHistorial] = useState({
    total: 0,
    limit: 10,
    offset: 0,
  });

  const [filtrosHistorial, setFiltrosHistorial] = useState({
    periodo: '',
    anio: '',
    limit: 10,
    offset: 0,
  });

  const [detalleCalculo, setDetalleCalculo] = useState(null);

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril',
    'Mayo', 'Junio', 'Julio', 'Agosto',
    'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];

  useEffect(() => {
    async function cargarReglas() {
      try {
        const respuesta = await listarReglasImpuestos();
        const disponibles = respuesta.reglas ?? [];

        setReglas(disponibles);

        if (disponibles.length > 0) {
          setReglaId(String(disponibles[0].id));
        }
      } catch (err) {
        setError(err.message || 'No se pudieron cargar las reglas fiscales.');
      } finally {
        setCargandoReglas(false);
      }
    }

    cargarReglas();
  }, []);

  const cargarHistorial = useCallback(async () => {
    setCargandoHistorial(true);

    try {
      const respuesta = await listarCalculos(filtrosHistorial);

      setCalculos(respuesta.calculos ?? []);
      setPaginacionHistorial(
        respuesta.paginacion ?? {
          total: 0,
          limit: 10,
          offset: 0,
        }
      );
    } catch (err) {
      setError(err.message || 'No se pudo cargar el historial.');
    } finally {
      setCargandoHistorial(false);
    }
  }, [filtrosHistorial]);

  async function verDetalle(id) {
  setError('');
  setDetalleCalculo(null);

  try {
    const respuesta = await obtenerCalculo(id);
    setDetalleCalculo(respuesta);
  } catch (err) {
    setError(err.message || 'No se pudo consultar el cálculo.');
  }
}

async function eliminarDelHistorial(calculo) {
  const confirmar = window.confirm(
    `¿Deseas eliminar el cálculo "${calculo.nombre_calculo || 'Cálculo fiscal'}"?`
  );

  if (!confirmar) return;

  setError('');

  try {
    await eliminarCalculo(calculo.id);

    setMensaje('Cálculo eliminado correctamente.');
    setDetalleCalculo(null);

    if (calculos.length === 1 && filtrosHistorial.offset > 0) {
      setFiltrosHistorial((anterior) => ({
        ...anterior,
        offset: Math.max(0, anterior.offset - anterior.limit),
      }));
    } else {
      await cargarHistorial();
    }
  } catch (err) {
    setError(err.message || 'No se pudo eliminar el cálculo.');
  }
}

async function descargarHistorial() {
  try {
    setError('');

    const blob = await exportarCalculos();
    const url = window.URL.createObjectURL(blob);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = 'historial-calculos.csv';

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    window.URL.revokeObjectURL(url);
  } catch (err) {
    setError(err.message || 'No se pudo exportar el historial.');
  }
}

function cambiarPaginaHistorial(offset) {
  setFiltrosHistorial((anterior) => ({
    ...anterior,
    offset,
  }));
}

  useEffect(() => {
    cargarHistorial();
  }, [cargarHistorial]);

  function obtenerDatos() {
    const datos = {
      regla_id: Number(reglaId),
      periodo,
      anio: Number(anio),
    };

    if (periodo === 'mensual') {
      datos.mes = Number(mes);
    }

    return datos;
  }

  async function simular() {
    setError('');
    setMensaje('');
    setResultado(null);

    if (!reglaId) {
      setError('Selecciona una regla fiscal antes de continuar.');
      return;
    }

    setProcesando(true);

    try {
      const respuesta = await simularCalculo(obtenerDatos());

      setResultado(respuesta.calculo ?? respuesta);
      setAviso(respuesta.aviso ?? '');
      setMensaje('Simulación realizada correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo realizar la simulación.');
    } finally {
      setProcesando(false);
    }
  }

  async function guardar() {
    if (!reglaId) {
      setError('Selecciona una regla fiscal antes de continuar.');
      return;
    }

    setError('');
    setMensaje('');
    setProcesando(true);

    try {
      const respuesta = await guardarCalculo(obtenerDatos());

      setResultado(respuesta.calculo ?? respuesta);
      setAviso(respuesta.aviso ?? '');
      setMensaje('El cálculo se guardó correctamente.');
      setFiltrosHistorial((anterior) => ({
        ...anterior,
        offset: 0,
      }));

      await cargarHistorial();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el cálculo.');
    } finally {
      setProcesando(false);
    }
  }

  const reglaSeleccionada = reglas.find(
    (regla) => String(regla.id) === String(reglaId)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
            <Calculator size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Calculadora fiscal
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Estima tus impuestos utilizando tus movimientos financieros.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mensaje && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          {mensaje}
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h2 className="mb-5 text-lg font-semibold text-gray-900 dark:text-white">
          Configuración del cálculo
        </h2>

        {cargandoReglas ? (
          <p className="text-sm text-gray-500">Cargando reglas fiscales...</p>
        ) : reglas.length === 0 ? (
          <p className="text-sm text-amber-600 dark:text-amber-400">
            No hay reglas fiscales activas disponibles.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Regla fiscal
              </label>

              <select
                value={reglaId}
                onChange={(e) => {
                  setReglaId(e.target.value);
                  setResultado(null);
                }}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                {reglas.map((regla) => (
                  <option key={regla.id} value={regla.id}>
                    {regla.nombre}
                  </option>
                ))}
              </select>

              {reglaSeleccionada?.descripcion && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {reglaSeleccionada.descripcion}
                </p>
              )}

              {reglaSeleccionada && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Base de cálculo:{' '}
                  {reglaSeleccionada.base_calculo === 'ingresos_menos_gastos'
                    ? 'Ingresos menos gastos'
                    : 'Ingresos'}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Periodo
              </label>

              <select
                value={periodo}
                onChange={(e) => {
                  setPeriodo(e.target.value);
                  setResultado(null);
                }}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="mensual">Mensual</option>
                <option value="anual">Anual</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Año
              </label>

              <input
                type="number"
                min="2000"
                max="2100"
                value={anio}
                onChange={(e) => {
                  setAnio(e.target.value);
                  setResultado(null);
                }}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>

            {periodo === 'mensual' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Mes
                </label>

                <select
                  value={mes}
                  onChange={(e) => {
                    setMes(Number(e.target.value));
                    setResultado(null);
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  {meses.map((nombre, indice) => (
                    <option key={indice + 1} value={indice + 1}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {reglas.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={simular}
              disabled={procesando || cargandoReglas}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {procesando ? (
                <RefreshCw className="animate-spin" size={18} />
              ) : (
                <Calculator size={18} />
              )}
              Simular cálculo
            </button>

            <button
              type="button"
              onClick={guardar}
              disabled={procesando || cargandoReglas}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <Save size={18} />
              Guardar cálculo
            </button>
          </div>
        )}
      </section>

      {resultado && (
        <ResultadoCalculo calculo={resultado} aviso={aviso} />
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Filtrar historial
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Consulta tus cálculos guardados por periodo y año.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Periodo
            </label>
            <select
              value={filtrosHistorial.periodo}
              onChange={(e) =>
                setFiltrosHistorial((anterior) => ({
                  ...anterior,
                  periodo: e.target.value,
                  offset: 0,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              <option value="">Todos los periodos</option>
              <option value="mensual">Mensual</option>
              <option value="anual">Anual</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Año
            </label>
            <input
              type="number"
              min="2000"
              max="2100"
              placeholder="Todos los años"
              value={filtrosHistorial.anio}
              onChange={(e) =>
                setFiltrosHistorial((anterior) => ({
                  ...anterior,
                  anio: e.target.value,
                  offset: 0,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </section>

      <HistorialCalculos
        calculos={calculos}
        cargando={cargandoHistorial}
        paginacion={paginacionHistorial}
        onVerDetalle={verDetalle}
        onEliminar={eliminarDelHistorial}
        onExportar={descargarHistorial}
        onCambiarPagina={cambiarPaginaHistorial}
      />

      {detalleCalculo?.calculo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Detalle del cálculo
              </h2>

              <button
                type="button"
                onClick={() => setDetalleCalculo(null)}
                className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Nombre
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {detalleCalculo.calculo.nombre_calculo || 'Cálculo fiscal'}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Periodo
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {detalleCalculo.calculo.periodo} {detalleCalculo.calculo.anio}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Ingresos
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatoMoneda(detalleCalculo.calculo.total_ingresos)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Gastos
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatoMoneda(detalleCalculo.calculo.total_gastos)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Base gravable estimada
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatoMoneda(detalleCalculo.calculo.base_gravable_estimada)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Porcentaje aplicado
                </p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {detalleCalculo.calculo.porcentaje_aplicado}%
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Impuesto estimado
              </p>
              <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                {formatoMoneda(detalleCalculo.calculo.impuesto_estimado)}
              </p>
            </div>

            {detalleCalculo.aviso && (
              <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                {detalleCalculo.aviso}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CalculadoraPage;
