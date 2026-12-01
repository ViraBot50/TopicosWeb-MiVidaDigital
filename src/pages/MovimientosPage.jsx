import { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  AlertCircle,
  RefreshCw,
  Download,
} from 'lucide-react';

import {
  listarCategoriasFinancieras,
  listarMovimientos,
  crearMovimiento,
  actualizarMovimiento,
  eliminarMovimiento,
  exportarMovimientos,
} from '../api/movimientos';

import FormularioMovimiento from '../components/movimientos/FormularioMovimiento';
import ListaMovimientos from '../components/movimientos/ListaMovimientos';
import { 
  listarDocumentos,
  descargarDocumento,
} from '../api/documentos';

function formatoMoneda(valor) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(Number(valor) || 0);
}


async function listarTodosLosDocumentos() {
  const documentos = [];
  const limite = 100;
  let offset = 0;
  let total = 0;

  do {
    const respuesta = await listarDocumentos({ limit: limite, offset });

    documentos.push(...(respuesta.documentos ?? []));
    total = respuesta.paginacion?.total ?? documentos.length;
    offset += limite;
  } while (offset < total);

  return documentos;
}

function MovimientosPage() {
  const [descargandoDocumentoId, setDescargandoDocumentoId] = useState(null);
  const [exportandoCSV, setExportandoCSV] = useState(false);
  const [movimientos, setMovimientos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [cargandoDocumentos, setCargandoDocumentos] = useState(false);
  const [paginacion, setPaginacion] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [movimientoEditar, setMovimientoEditar] = useState(null);


  async function descargarComprobante(documento) {
    setError('');
    setDescargandoDocumentoId(documento.id);

    try {
      await descargarDocumento(documento.id, documento.nombre);
    } catch (err) {
      setError(err.message || 'No se pudo descargar el comprobante.');
    } finally {
      setDescargandoDocumentoId(null);
    }
  }

  async function descargarCSV() {
    setExportandoCSV(true);

    try {
      setError('');

      const blob = await exportarMovimientos();
      const url = window.URL.createObjectURL(blob);
      const enlace = document.createElement('a');

      enlace.href = url;
      enlace.download = 'mis-movimientos.csv';

      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || 'No se pudo descargar el archivo CSV.');
    } finally {
      setExportandoCSV(false);
    }
  }

  const [filtros, setFiltros] = useState({
    q: '',
    tipo: '',
    desde: '',
    hasta: '',
    orden: 'fecha_desc',
    limit: 10,
    offset: 0,
  });

  const cargarDatos = useCallback(async () => {
    setCargandoDocumentos(true);
    setCargando(true);
    setError('');

    try {
      const [respuestaMovimientos, respuestaCategorias, respuestaDocumentos] =
      await Promise.all([
        listarMovimientos(filtros),
        listarCategoriasFinancieras({ activa: true }),
        listarTodosLosDocumentos(),
      ]);

    setMovimientos(respuestaMovimientos.movimientos ?? []);
    setPaginacion(respuestaMovimientos.paginacion ?? null);
    setCategorias(respuestaCategorias.categorias ?? []);
    setDocumentos(respuestaDocumentos);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los movimientos.');
    } finally {
      setCargando(false);
      setCargandoDocumentos(false);
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  function cambiarFiltro(campo, valor) {
    setFiltros((anterior) => ({
      ...anterior,
      [campo]: valor,
      offset: 0,
    }));
  }

  async function guardar(datos) {
    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      if (movimientoEditar) {
        await actualizarMovimiento(movimientoEditar.id, datos);
        setMensaje('Movimiento actualizado correctamente.');
      } else {
        await crearMovimiento(datos);
        setMensaje('Movimiento registrado correctamente.');
      }

      setMostrarFormulario(false);
      setMovimientoEditar(null);

      await cargarDatos();

      return true;
    } catch (err) {
      setError(err.message || 'No se pudo guardar el movimiento.');
      return false;
    } finally {
      setGuardando(false);
    }
  }

  function editar(movimiento) {
    setMovimientoEditar(movimiento);
    setMostrarFormulario(true);
    setError('');
    setMensaje('');
  }

  function cancelarFormulario() {
    setMostrarFormulario(false);
    setMovimientoEditar(null);
  }

  async function eliminar(movimiento) {
    const confirmado = window.confirm(
      `¿Deseas eliminar el movimiento "${movimiento.concepto}"? Esta acción no se puede deshacer.`
    );

    if (!confirmado) return;

    setError('');
    setMensaje('');

    try {
      await eliminarMovimiento(movimiento.id);
      setMensaje('Movimiento eliminado correctamente.');

      if (movimientos.length === 1 && filtros.offset > 0) {
        setFiltros((anterior) => ({
          ...anterior,
          offset: Math.max(0, anterior.offset - anterior.limit),
        }));
      } else {
        await cargarDatos();
      }
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el movimiento.');
    }
  }

  const totalIngresos = movimientos
    .filter((movimiento) => movimiento.tipo === 'ingreso')
    .reduce((total, movimiento) => total + Number(movimiento.monto), 0);

  const totalGastos = movimientos
    .filter((movimiento) => movimiento.tipo === 'gasto')
    .reduce((total, movimiento) => total + Number(movimiento.monto), 0);

  const balance = totalIngresos - totalGastos;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
            <Wallet size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Movimientos financieros
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Controla tus ingresos y gastos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMovimientoEditar(null);
            setMostrarFormulario(!mostrarFormulario);
            setError('');
            setMensaje('');
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Registrar movimiento
        </button>

        <button
            type="button"
            disabled={exportandoCSV}
            onClick={descargarCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
            <Download
              size={16}
              className={exportandoCSV ? 'animate-spin' : ''}
            />
            {exportandoCSV ? 'Exportando...' : 'Exportar CSV'}
        </button>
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

      {mostrarFormulario && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <FormularioMovimiento
            categorias={categorias}
            documentos={documentos}
            cargandoDocumentos={cargandoDocumentos}
            movimiento={movimientoEditar}
            onGuardar={guardar}
            onCancelar={cancelarFormulario}
            guardando={guardando}
          />
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2 text-green-600 dark:bg-green-950/30 dark:text-green-400">
              <TrendingUp size={21} />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Ingresos de esta página
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-green-600 dark:text-green-400">
            {formatoMoneda(totalIngresos)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-950/30 dark:text-red-400">
              <TrendingDown size={21} />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Gastos de esta página
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-red-600 dark:text-red-400">
            {formatoMoneda(totalGastos)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">
              <ArrowLeftRight size={21} />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Balance de esta página
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
            {formatoMoneda(balance)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-4 flex items-center gap-2">
          <Search size={19} className="text-gray-500" />
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Buscar y filtrar movimientos
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={filtros.q}
            onChange={(e) => cambiarFiltro('q', e.target.value)}
            placeholder="Buscar concepto..."
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />

          <select
            value={filtros.tipo}
            onChange={(e) => cambiarFiltro('tipo', e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          >
            <option value="">Todos los tipos</option>
            <option value="ingreso">Ingresos</option>
            <option value="gasto">Gastos</option>
          </select>

          <input
            type="date"
            value={filtros.desde}
            onChange={(e) => cambiarFiltro('desde', e.target.value)}
            aria-label="Fecha desde"
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />

          <input
            type="date"
            value={filtros.hasta}
            onChange={(e) => cambiarFiltro('hasta', e.target.value)}
            aria-label="Fecha hasta"
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />

          <select
            value={filtros.orden}
            onChange={(e) => cambiarFiltro('orden', e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          >
            <option value="fecha_desc">Más recientes</option>
            <option value="fecha_asc">Más antiguos</option>
            <option value="monto_desc">Mayor monto</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            setFiltros({
              q: '',
              tipo: '',
              desde: '',
              hasta: '',
              orden: 'fecha_desc',
              limit: 10,
              offset: 0,
            })
          }
          className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          Limpiar filtros
        </button>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Historial de movimientos
          </h2>

          <button
            type="button"
            onClick={cargarDatos}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            Actualizar
          </button>
        </div>

        <ListaMovimientos
          movimientos={movimientos}
          cargando={cargando}
          onEditar={editar}
          onEliminar={eliminar}
          onDescargarDocumento={descargarComprobante}
          descargandoDocumentoId={descargandoDocumentoId}
        />

        {paginacion && paginacion.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Mostrando {filtros.offset + 1}–
              {Math.min(filtros.offset + movimientos.length, paginacion.total)}{' '}
              de {paginacion.total} movimientos
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={filtros.offset === 0 || cargando}
                onClick={() =>
                  setFiltros((anterior) => ({
                    ...anterior,
                    offset: Math.max(0, anterior.offset - anterior.limit),
                  }))
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 disabled:opacity-40 dark:border-gray-600 dark:text-gray-300"
              >
                Anterior
              </button>

              <button
                type="button"
                disabled={
                  filtros.offset + movimientos.length >= paginacion.total ||
                  cargando
                }
                onClick={() =>
                  setFiltros((anterior) => ({
                    ...anterior,
                    offset: anterior.offset + anterior.limit,
                  }))
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 disabled:opacity-40 dark:border-gray-600 dark:text-gray-300"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default MovimientosPage;
