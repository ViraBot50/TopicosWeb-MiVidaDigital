import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Search, RefreshCw, Pencil, Trash2, Eye, X, FileText,
  ShieldCheck, ExternalLink, Phone, Building2, Hash, CalendarDays,
  Bell, ClipboardList, Save, Download, LoaderCircle,
} from 'lucide-react';
import Avisos from '../components/Avisos';
import {
  listarFichas, crearFicha, obtenerFicha, actualizarFicha, eliminarFicha,
} from '../api/fichas';
import { listarDocumentos, descargarDocumento } from '../api/documentos';

const LIMITE = 10;

const TIPOS_FICHA = [
  'general',
  'identificacion',
  'financiero',
  'servicio',
  'salud',
  'educativo',
  'laboral',
];

const FORM_INICIAL = {
  nombre: '',
  tipo: 'general',
  tipo_personalizado: '',
  numero_referencia: '',
  institucion_emisora: '',
  telefono_contacto: '',
  sitio_web: '',
  notas_privadas: '',
  documento_id: '',
  datos_adicionales: '{}',
};

const CLASE_INPUT = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const CLASE_LABEL = 'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300';

function fecha(valor) {
  if (!valor) return '—';
  const date = new Date(valor);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-MX');
}

function normalizarFicha(respuesta) {
  return respuesta?.ficha ?? respuesta;
}

// Acepta 10 dígitos nacionales o 10 dígitos con prefijo 52.
function validarTelefono(valor) {
  if (!valor.trim()) return '';

  const limpio = valor.replace(/[\s\-().]/g, '');

  if (!/^\+?\d+$/.test(limpio)) {
    return 'Utiliza únicamente números y, opcionalmente, el prefijo +52.';
  }

  const digitos = limpio.replace(/^\+/, '');

  if (!/^(?:52)?\d{10}$/.test(digitos)) {
    return 'Ingresa un teléfono de 10 dígitos o con el prefijo +52.';
  }

  return '';
}

// Acepta direcciones HTTP y HTTPS.
function validarSitioWeb(valor) {
  if (!valor.trim()) return '';

  try {
    const url = new URL(valor.trim());

    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'La dirección debe comenzar con http:// o https://.';
    }

    if (!url.hostname.includes('.') || url.hostname.startsWith('.') || url.hostname.endsWith('.')) {
      return 'Ingresa una dirección web válida, por ejemplo https://ejemplo.com.';
    }

    return '';
  } catch {
    return 'Ingresa una URL válida, por ejemplo https://ejemplo.com.';
  }
}

function InformacionPage() {
  const [fichas, setFichas] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [tiposPersonalizados, setTiposPersonalizados] = useState([]);
  const [filtros, setFiltros] = useState({
    q: '',
    referencia: '',
    tipo: '',
    orden: 'recientes',
  });
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [erroresCampos, setErroresCampos] = useState({});
  const [accionFicha, setAccionFicha] = useState(null);
  const [descargandoDocumentoId, setDescargandoDocumentoId] = useState(null);

  const manejarError = useCallback((fallo) => {
    if (fallo?.status !== 401) {
      setError(fallo?.message || 'Ocurrió un error inesperado.');
    }
  }, []);

  const cargarFichas = useCallback(async () => {
    setCargando(true);

    try {
      const respuesta = await listarFichas({
        ...filtros,
        limit: LIMITE,
        offset,
      });

      setFichas(respuesta.fichas ?? []);
      setTotal(respuesta.paginacion?.total ?? 0);
      setError('');
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setCargando(false);
    }
  }, [filtros, offset, manejarError]);

  const cargarTiposPersonalizados = useCallback(async () => {
    try {
      const tiposEncontrados = new Set();
      let offsetTipos = 0;
      let totalTipos = 0;

      do {
        const respuesta = await listarFichas({
          limit: 100,
          offset: offsetTipos,
        });

        const registros = respuesta.fichas ?? [];

        registros.forEach((ficha) => {
          const tipo = (ficha.tipo ?? '').trim().toLowerCase();

          if (tipo && !TIPOS_FICHA.includes(tipo)) {
            tiposEncontrados.add(tipo);
          }
        });

        totalTipos = respuesta.paginacion?.total ?? registros.length;
        offsetTipos += registros.length;

        if (registros.length === 0) break;
      } while (offsetTipos < totalTipos);

      const tiposOrdenados = [...tiposEncontrados].sort((a, b) =>
        a.localeCompare(b, 'es')
      );

      setTiposPersonalizados(tiposOrdenados);

      setFiltros((actual) => {
        if (
          actual.tipo &&
          !TIPOS_FICHA.includes(actual.tipo) &&
          !tiposEncontrados.has(actual.tipo)
        ) {
          return { ...actual, tipo: '' };
        }

        return actual;
      });
    } catch (fallo) {
      manejarError(fallo);
    }
  }, [manejarError]);

  useEffect(() => {
    cargarFichas();
  }, [cargarFichas]);

  useEffect(() => {
    cargarTiposPersonalizados();
  }, [cargarTiposPersonalizados]);

  useEffect(() => {
    async function cargarDocumentos() {
      try {
        const respuesta = await listarDocumentos({
          limit: 100,
          offset: 0,
          orden: 'nombre',
        });

        setDocumentos(respuesta.documentos ?? []);
      } catch (fallo) {
        if (fallo?.status !== 401) setDocumentos([]);
      }
    }

    cargarDocumentos();
  }, []);

  function cambiarFiltro(campo, valor) {
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
    setOffset(0);
  }

  function abrirNueva() {
    setEditando(null);
    setForm(FORM_INICIAL);
    setErroresCampos({});
    setError('');
    setModal(true);
  }

  async function abrirEdicion(ficha) {
    setError('');
    setAccionFicha({ id: ficha.id, tipo: 'editar' });

    try {
      const respuesta = await obtenerFicha(ficha.id);
      const datos = normalizarFicha(respuesta);

      const tipoGuardado = (datos.tipo ?? 'general').toLowerCase();
      const tipoPredefinido = TIPOS_FICHA.includes(tipoGuardado);

      setEditando(datos.id);
      setForm({
        nombre: datos.nombre ?? '',
        tipo: tipoPredefinido ? tipoGuardado : 'otro',
        tipo_personalizado: tipoPredefinido ? '' : (datos.tipo ?? ''),
        numero_referencia: datos.numero_referencia ?? '',
        institucion_emisora: datos.institucion_emisora ?? '',
        telefono_contacto: datos.telefono_contacto ?? '',
        sitio_web: datos.sitio_web ?? '',
        notas_privadas: datos.notas_privadas ?? '',
        documento_id: datos.documento_id ? String(datos.documento_id) : '',
        datos_adicionales: JSON.stringify(datos.datos_adicionales ?? {}, null, 2),
      });

      setErroresCampos({});
      setModal(true);
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setAccionFicha(null);
    }
  }

  async function verDetalle(ficha) {
    setError('');
    setAccionFicha({ id: ficha.id, tipo: 'detalle' });

    try {
      const respuesta = await obtenerFicha(ficha.id);
      setDetalle(normalizarFicha(respuesta));
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setAccionFicha(null);
    }
  }

  function cambiarCampo(campo, valor) {
  setForm((actual) => ({ ...actual, [campo]: valor }));

  if (campo === 'telefono_contacto') {
    setErroresCampos((actual) => ({
      ...actual,
      telefono_contacto: validarTelefono(valor),
    }));
  }

  if (campo === 'sitio_web') {
    setErroresCampos((actual) => ({
      ...actual,
      sitio_web: validarSitioWeb(valor),
    }));
  }

  if (campo === 'datos_adicionales') {
    let mensajeError = '';

    try {
      const adicionales = JSON.parse(valor || '{}');

      if (!adicionales || Array.isArray(adicionales) || typeof adicionales !== 'object') {
        mensajeError = 'Los datos adicionales deben ser un objeto JSON.';
      } else {
        const entradas = Object.entries(adicionales);

        if (
          entradas.length > 20 ||
          entradas.some(([k, v]) => k.length > 50 || typeof v !== 'string' || v.length > 300)
        ) {
          mensajeError = 'Usa máximo 20 propiedades; claves de 50 y valores de texto de 300 caracteres.';
        }
      }
    } catch (fallo) {
      mensajeError = fallo instanceof SyntaxError
        ? 'El JSON no es válido. Revisa las comas, llaves y comillas.'
        : 'Los datos adicionales no son válidos.';
    }

    setErroresCampos((actual) => ({
      ...actual,
      datos_adicionales: mensajeError,
    }));
  }
}

  async function guardar(evento) {
    evento.preventDefault();
    setError('');
    setMensaje('');

    const nuevosErrores = {
      telefono_contacto: validarTelefono(form.telefono_contacto),
      sitio_web: validarSitioWeb(form.sitio_web),
      tipo_personalizado:
        form.tipo === 'otro' && !form.tipo_personalizado.trim()
          ? 'Escribe el tipo personalizado.'
          : '',
    };

    setErroresCampos(nuevosErrores);

    if (Object.values(nuevosErrores).some(Boolean)) {
      setError('Corrige los campos señalados antes de guardar.');
      return;
    }

    let adicionales;

    try {
      adicionales = JSON.parse(form.datos_adicionales || '{}');

      if (!adicionales || Array.isArray(adicionales) || typeof adicionales !== 'object') {
        throw new Error('Los datos adicionales deben ser un objeto JSON.');
      }

      const entradas = Object.entries(adicionales);

      if (
        entradas.length > 20 ||
        entradas.some(([k, v]) => k.length > 50 || typeof v !== 'string' || v.length > 300)
      ) {
        throw new Error(
          'Usa máximo 20 propiedades; claves de 50 y valores de texto de 300 caracteres.'
        );
      }
    } catch (fallo) {
  setErroresCampos((actual) => ({
    ...actual,
    datos_adicionales: fallo instanceof SyntaxError
      ? 'El JSON no es válido. Revisa las comas, llaves y comillas.'
      : fallo.message || 'Los datos adicionales no son válidos.',
  }));

  return;
}

    const datos = {
      nombre: form.nombre.trim(),
      tipo: (
        form.tipo === 'otro'
          ? form.tipo_personalizado
          : form.tipo
      ).trim().toLowerCase() || 'general',
      numero_referencia: form.numero_referencia.trim() || null,
      institucion_emisora: form.institucion_emisora.trim() || null,
      telefono_contacto: form.telefono_contacto.trim() || null,
      sitio_web: form.sitio_web.trim() || null,
      notas_privadas: form.notas_privadas || null,
      documento_id: form.documento_id ? Number(form.documento_id) : null,
      datos_adicionales: adicionales,
    };

    setGuardando(true);

    try {
      const respuesta = editando
        ? await actualizarFicha(editando, datos)
        : await crearFicha(datos);

      setMensaje(
        respuesta.mensaje ||
        (editando ? 'Información actualizada.' : 'Ficha creada correctamente.')
      );

      setModal(false);
      setEditando(null);
      setErroresCampos({});
      setOffset(0);

      if (detalle?.id === editando) {
        setDetalle(normalizarFicha(respuesta));
      }

      await cargarFichas();
      await cargarTiposPersonalizados();
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(ficha) {
    if (
      !window.confirm(
        `¿Eliminar la ficha "${ficha.nombre}"? El documento y sus tareas/recordatorios vinculados se conservarán.`
      )
    ) {
      return;
    }

    setError('');
    setMensaje('');
    setAccionFicha({ id: ficha.id, tipo: 'eliminar' });

    try {
      const respuesta = await eliminarFicha(ficha.id);

      setMensaje(respuesta.mensaje || 'Ficha eliminada correctamente.');

      if (detalle?.id === ficha.id) {
        setDetalle(null);
      }

      await cargarFichas();
      await cargarTiposPersonalizados();
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setAccionFicha(null);
    }
  }

  async function descargarArchivo(documento) {
    if (!documento?.id) return;

    setError('');
    setMensaje('');
    setDescargandoDocumentoId(documento.id);

    try {
      await descargarDocumento(documento.id, documento.nombre);
      setMensaje('Documento descargado correctamente.');
    } catch (fallo) {
      manejarError(fallo);
    } finally {
      setDescargandoDocumentoId(null);
    }
  }

  const pagina = Math.floor(offset / LIMITE) + 1;
  const paginas = Math.max(1, Math.ceil(total / LIMITE));

  const hayAccionFicha = Boolean(accionFicha);

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck size={19} />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Bóveda de información
            </span>
          </div>

          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Información personal
          </h1>

          <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Registra y consulta datos importantes de instituciones, servicios,
            cuentas y referencias personales.
          </p>
        </div>

        <button
          onClick={abrirNueva}
          disabled={guardando}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus size={18} />
          Nueva ficha
        </button>
      </header>

      <Avisos mensaje={mensaje} error={error} />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search size={17} className="absolute left-3 top-3 text-slate-400" />

            <input
              aria-label="Buscar por nombre"
              value={filtros.q}
              onChange={(e) => cambiarFiltro('q', e.target.value)}
              placeholder="Buscar por nombre..."
              className={`${CLASE_INPUT} pl-9`}
            />
          </div>

          <input
            aria-label="Buscar por referencia"
            value={filtros.referencia}
            onChange={(e) => cambiarFiltro('referencia', e.target.value)}
            placeholder="Número de referencia"
            className={CLASE_INPUT}
          />

          <select
            aria-label="Filtrar por tipo"
            value={filtros.tipo}
            onChange={(e) => cambiarFiltro('tipo', e.target.value)}
            className={CLASE_INPUT}
          >
            <option value="">Todos los tipos</option>
            <option value="general">General</option>
            <option value="identificacion">Identificación</option>
            <option value="financiero">Financiero</option>
            <option value="servicio">Servicio</option>
            <option value="salud">Salud</option>
            <option value="educativo">Educativo</option>
            <option value="laboral">Laboral</option>

            {tiposPersonalizados.length > 0 && (
              <optgroup label="Otros (personalizados)">
                {tiposPersonalizados.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            Ordenar

            <select
              value={filtros.orden}
              onChange={(e) => cambiarFiltro('orden', e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="recientes">Más recientes</option>
              <option value="nombre">Nombre</option>
            </select>
          </label>

          <button
            onClick={cargarFichas}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700">
          <div>
            <h2 className="font-semibold text-slate-800 dark:text-white">Mis fichas</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{total} registros</p>
          </div>

          <FileText className="text-emerald-600 dark:text-emerald-400" size={20} />
        </div>

        {cargando && fichas.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <LoaderCircle size={18} className="animate-spin" />
            Cargando información...
          </div>
        ) : fichas.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <FileText size={23} />
            </div>

            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Todavía no tienes fichas
            </p>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Agrega información importante para tenerla organizada en un solo lugar.
            </p>

            <button
              onClick={abrirNueva}
              className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Crear primera ficha
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {fichas.map((ficha) => {
              const accionActual = accionFicha?.id === ficha.id
                ? accionFicha.tipo
                : null;

              return (
                <article
                  key={ficha.id}
                  className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-700/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-800 dark:text-white">
                        {ficha.nombre}
                      </h3>

                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        {ficha.tipo || 'general'}
                      </span>

                      {ficha.tiene_notas && (
                        <span
                          title="Contiene notas privadas"
                          className="text-xs text-amber-600 dark:text-amber-400"
                        >
                          • Notas privadas
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      {ficha.numero_referencia && (
                        <span className="inline-flex items-center gap-1">
                          <Hash size={13} />
                          {ficha.numero_referencia}
                        </span>
                      )}

                      {ficha.institucion_emisora && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 size={13} />
                          {ficha.institucion_emisora}
                        </span>
                      )}

                      {ficha.documento?.nombre && (
                        <span className="inline-flex items-center gap-1">
                          <FileText size={13} />
                          {ficha.documento.nombre}
                        </span>
                      )}

                      <span>Actualizada: {fecha(ficha.updated_at)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => verDetalle(ficha)}
                      disabled={hayAccionFicha}
                      title="Ver ficha"
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      {accionActual === 'detalle'
                        ? <LoaderCircle size={17} className="animate-spin" />
                        : <Eye size={17} />}
                    </button>

                    <button
                      onClick={() => abrirEdicion(ficha)}
                      disabled={hayAccionFicha}
                      title="Editar ficha"
                      className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-600 dark:text-blue-400 dark:hover:bg-blue-950"
                    >
                      {accionActual === 'editar'
                        ? <LoaderCircle size={17} className="animate-spin" />
                        : <Pencil size={17} />}
                    </button>

                    <button
                      onClick={() => eliminar(ficha)}
                      disabled={hayAccionFicha}
                      title="Eliminar ficha"
                      className="rounded-lg border border-slate-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-slate-600 dark:text-red-400 dark:hover:bg-red-950"
                    >
                      {accionActual === 'eliminar'
                        ? <LoaderCircle size={17} className="animate-spin" />
                        : <Trash2 size={17} />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400">
              Página {pagina} de {paginas}
            </span>

            <div className="flex gap-2">
              <button
                disabled={offset === 0 || cargando}
                onClick={() => setOffset((v) => Math.max(0, v - LIMITE))}
                className="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
              >
                Anterior
              </button>

              <button
                disabled={offset + LIMITE >= total || cargando}
                onClick={() => setOffset((v) => v + LIMITE)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </section>

      {detalle && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900 dark:bg-slate-800">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Detalle de ficha
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-800 dark:text-white">
                {detalle.nombre}
              </h2>
            </div>

            <button
              onClick={() => setDetalle(null)}
              aria-label="Cerrar detalle"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Dato icon={Hash} etiqueta="Referencia" valor={detalle.numero_referencia} />
            <Dato icon={Building2} etiqueta="Institución" valor={detalle.institucion_emisora} />
            <Dato icon={Phone} etiqueta="Teléfono" valor={detalle.telefono_contacto} />
            <Dato icon={FileText} etiqueta="Documento vinculado" valor={detalle.documento?.nombre} />
            <Dato icon={CalendarDays} etiqueta="Fecha de emisión" valor={fecha(detalle.documento?.fecha_emision)} />
            <Dato icon={CalendarDays} etiqueta="Vencimiento" valor={fecha(detalle.documento?.fecha_vencimiento)} />
          </div>

          {detalle.documento?.id && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex min-w-0 items-center gap-2">
                <FileText size={19} className="shrink-0 text-emerald-600 dark:text-emerald-400" />

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {detalle.documento.nombre}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Documento relacionado
                  </p>
                </div>
              </div>

              <button
                onClick={() => descargarArchivo(detalle.documento)}
                disabled={descargandoDocumentoId === detalle.documento.id}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
              >
                {descargandoDocumentoId === detalle.documento.id ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Descargando...
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Descargar documento
                  </>
                )}
              </button>
            </div>
          )}

          {detalle.sitio_web && (
            <p className="mt-4 text-sm">
              <a
                href={detalle.sitio_web}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {detalle.sitio_web}
                <ExternalLink size={14} />
              </a>
            </p>
          )}

          {detalle.notas_privadas && (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-500/10">
              <p className="mb-1 text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">
                Notas privadas
              </p>

              <p className="whitespace-pre-wrap text-sm text-amber-950 dark:text-amber-100">
                {detalle.notas_privadas}
              </p>
            </div>
          )}

          {detalle.datos_adicionales && Object.keys(detalle.datos_adicionales).length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                Datos adicionales
              </h3>

              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(detalle.datos_adicionales).map(([k, v]) => (
                  <Dato key={k} etiqueta={k} valor={v} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800 dark:text-white">
                <ClipboardList size={17} />
                Tareas vinculadas
              </h3>

              {detalle.tareas?.length ? (
                <div className="space-y-2">
                  {detalle.tareas.map((t) => {
                    const estados = {
                      pendiente: {
                        etiqueta: 'Pendiente',
                        clases: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
                      },
                      en_progreso: {
                        etiqueta: 'En progreso',
                        clases: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
                      },
                      completada: {
                        etiqueta: 'Completada',
                        clases: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
                      },
                      cancelada: {
                        etiqueta: 'Cancelada',
                        clases: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
                      },
                    };

                    const estado = estados[t.estado] ?? {
                      etiqueta: t.estado || 'Sin estado',
                      clases: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
                    };

                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                            {t.titulo}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${estado.clases}`}
                        >
                          {estado.etiqueta}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 p-3 text-sm text-slate-500 dark:border-slate-700">
                  Sin tareas vinculadas.
                </p>
              )}
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800 dark:text-white">
                <Bell size={17} />
                Recordatorios vinculados
              </h3>

              {detalle.recordatorios?.length ? (
                detalle.recordatorios.map((r) => (
                  <p key={r.id} className="mb-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900">
                    {r.titulo}
                    <span className="text-xs text-slate-500"> · {fecha(r.fecha_evento)}</span>
                  </p>
                ))
              ) : (
                <p className="text-sm text-slate-500">Sin recordatorios vinculados.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal"
            className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 id="titulo-modal" className="text-xl font-bold text-slate-800 dark:text-white">
                  {editando ? 'Editar ficha' : 'Nueva ficha de información'}
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Los campos opcionales pueden dejarse vacíos.
                </p>
              </div>

              <button
                onClick={() => setModal(false)}
                disabled={guardando}
                aria-label="Cerrar formulario"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={guardar} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nombre *">
                  <input
                    required
                    maxLength={150}
                    value={form.nombre}
                    onChange={(e) => cambiarCampo('nombre', e.target.value)}
                    className={CLASE_INPUT}
                    placeholder="Ej. Seguro del automóvil"
                  />
                </Campo>

                <Campo label="Tipo">
                  <select
                    value={form.tipo}
                    onChange={(e) => {
                      cambiarCampo('tipo', e.target.value);
                      if (e.target.value !== 'otro') {
                        cambiarCampo('tipo_personalizado', '');
                      }
                    }}
                    className={CLASE_INPUT}
                  >
                    <option value="general">General</option>
                    <option value="identificacion">Identificación</option>
                    <option value="financiero">Financiero</option>
                    <option value="servicio">Servicio</option>
                    <option value="salud">Salud</option>
                    <option value="educativo">Educativo</option>
                    <option value="laboral">Laboral</option>
                    <option value="otro">Otro</option>
                  </select>

                  {form.tipo === 'otro' && (
                    <div className="mt-2">
                      <input
                        required
                        maxLength={40}
                        value={form.tipo_personalizado}
                        onChange={(e) =>
                          cambiarCampo('tipo_personalizado', e.target.value)
                        }
                        aria-invalid={Boolean(erroresCampos.tipo_personalizado)}
                        className={`${CLASE_INPUT} ${
                          erroresCampos.tipo_personalizado
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                            : ''
                        }`}
                        placeholder="Escribe el tipo de información..."
                      />

                      {erroresCampos.tipo_personalizado && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                          {erroresCampos.tipo_personalizado}
                        </p>
                      )}
                    </div>
                  )}
                </Campo>

                <Campo label="Número de referencia">
                  <input
                    maxLength={100}
                    value={form.numero_referencia}
                    onChange={(e) => cambiarCampo('numero_referencia', e.target.value)}
                    className={CLASE_INPUT}
                  />
                </Campo>

                <Campo label="Institución emisora">
                  <input
                    maxLength={150}
                    value={form.institucion_emisora}
                    onChange={(e) => cambiarCampo('institucion_emisora', e.target.value)}
                    className={CLASE_INPUT}
                  />
                </Campo>

                <Campo label="Teléfono de contacto">
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={20}
                    value={form.telefono_contacto}
                    onChange={(e) => cambiarCampo('telefono_contacto', e.target.value)}
                    aria-invalid={Boolean(erroresCampos.telefono_contacto)}
                    className={`${CLASE_INPUT} ${
                      erroresCampos.telefono_contacto
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                        : ''
                    }`}
                    placeholder="+52 461 000 0000"
                  />

                  {erroresCampos.telefono_contacto && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                      {erroresCampos.telefono_contacto}
                    </p>
                  )}
                </Campo>

                <Campo label="Sitio web">
                  <input
                    type="text"
                    inputMode="url"
                    maxLength={300}
                    value={form.sitio_web}
                    onChange={(e) => cambiarCampo('sitio_web', e.target.value)}
                    aria-invalid={Boolean(erroresCampos.sitio_web)}
                    className={`${CLASE_INPUT} ${
                      erroresCampos.sitio_web
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                        : ''
                    }`}
                    placeholder="https://ejemplo.com"
                  />

                  {erroresCampos.sitio_web && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                      {erroresCampos.sitio_web}
                    </p>
                  )}
                </Campo>
              </div>

              <Campo label="Documento relacionado">
                <select
                  value={form.documento_id}
                  onChange={(e) => cambiarCampo('documento_id', e.target.value)}
                  className={CLASE_INPUT}
                >
                  <option value="">Sin documento vinculado</option>

                  {documentos.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nombre}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-xs text-slate-500">
                  Solo se muestran los primeros 100 documentos disponibles.
                </p>
              </Campo>

              <Campo label="Notas privadas">
                <textarea
                  rows={4}
                  maxLength={5000}
                  value={form.notas_privadas}
                  onChange={(e) => cambiarCampo('notas_privadas', e.target.value)}
                  className={CLASE_INPUT}
                  placeholder="Información sensible o notas que quieras conservar..."
                />

                <p className="mt-1 text-xs text-slate-500">
                  El backend almacena estas notas cifradas.
                </p>
              </Campo>

              <Campo label="Datos adicionales (JSON)">
  <textarea
    rows={4}
    value={form.datos_adicionales}
    onChange={(e) => cambiarCampo('datos_adicionales', e.target.value)}
    aria-invalid={Boolean(erroresCampos.datos_adicionales)}
    className={`${CLASE_INPUT} font-mono text-xs ${
      erroresCampos.datos_adicionales
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
        : ''
    }`}
    spellCheck="false"
    placeholder={'{\n  "usuario": "ejemplo"\n}'}
  />

  {erroresCampos.datos_adicionales && (
    <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
      {erroresCampos.datos_adicionales}
    </p>
  )}

  <p className="mt-1 text-xs text-slate-500">
    Objeto JSON con hasta 20 propiedades y valores de texto.
    Ejemplo: {"{"}"usuario": "ejemplo"{"}"}
  </p>
</Campo>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  disabled={guardando}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-50"
                >
                  {guardando ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Guardar ficha
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function Campo({ label, children }) {
  return (
    <div>
      <label className={CLASE_LABEL}>{label}</label>
      {children}
    </div>
  );
}

function Dato({ icon: Icon, etiqueta, valor }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
        {Icon && <Icon size={13} />}
        {etiqueta}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-slate-800 dark:text-slate-200">
        {valor || '—'}
      </p>
    </div>
  );
}

export default InformacionPage;
