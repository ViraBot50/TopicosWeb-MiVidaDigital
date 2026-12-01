import { useState } from 'react';
import {
  Cloud,
  CheckCircle2,
  ExternalLink,
  Unplug,
  RefreshCw,
} from 'lucide-react';

import { desconectarDrive, urlConectarDrive } from '../api/drive';

function DriveConexion({ drive, onCambio, onError }) {
  const [conectando, setConectando] = useState(false);
  const [desconectando, setDesconectando] = useState(false);
  async function desconectar() {
    setDesconectando(true);

    try {
      await desconectarDrive();
      await onCambio();
    } catch (error) {
      onError(error.message);
    } finally {
      setDesconectando(false);
    }
  }

  if (!drive.conectado) {
    return (
      <section className="overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-sky-50 shadow-sm dark:border-blue-900/60 dark:from-blue-950/40 dark:via-slate-950 dark:to-slate-900">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400">
              <Cloud size={30} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Conecta tu Google Drive
                </h2>

                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                  No conectado
                </span>
              </div>

              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Vincula tu cuenta de Google para integrar tu espacio
                de almacenamiento y administrar tus archivos desde
                MiVida Digital.
              </p>

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
                Podrás gestionar tu conexión desde esta sección.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={conectando}
            onClick={() => {
              setConectando(true);
              window.location.href = urlConectarDrive();
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
          >
            {conectando ? (
              <>
                <RefreshCw size={17} className="animate-spin" />
                Conectando...
              </>
            ) : (
              <>
                Conectar Google Drive
                <ExternalLink size={17} />
              </>
            )}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-sm dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-900">
      <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
            <CheckCircle2 size={30} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Google Drive conectado
              </h2>

              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                Activo
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Tu cuenta está vinculada correctamente.
            </p>

            {drive.correo && (
              <p className="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                {drive.correo}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={desconectar}
          disabled={desconectando}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          {desconectando ? (
            <>
              <RefreshCw size={17} className="animate-spin" />
              Desconectando...
            </>
          ) : (
            <>
              <Unplug size={17} />
              Desconectar
            </>
          )}
        </button>
      </div>
    </section>
  );
}

export default DriveConexion;
