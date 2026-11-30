import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Sun, Moon, Menu, LogOut } from 'lucide-react';

import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../auth/useAuth';
import { obtenerContadorNotificaciones } from '../../api/notificaciones';
import { INTERVALO_VERIFICAR_SESION_MS } from '../../config';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/archivos': 'Mis documentos',
  '/recordatorios': 'Recordatorios',
  '/calendario': 'Calendario',
  '/calculadora': 'Calculadora',
  '/tareas': 'Mis tareas',
  '/informacion': 'Información',
  '/configuracion': 'Configuración',
  '/notificaciones': 'Notificaciones',
};

function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const { theme, toggleTheme } = useTheme();
  const { cerrarSesion, estado, usuario } = useAuth();

  const [contador, setContador] = useState(0);
  const [errorFoto, setErrorFoto] = useState(false);

  const fotoUsuario = usuario?.foto;
  const nombreUsuario = usuario?.nombre?.trim();
  const inicialUsuario = nombreUsuario?.charAt(0).toUpperCase() || 'M';

  const title = pageTitles[location.pathname] || 'MiVida Digital';

  useEffect(() => {
    setErrorFoto(false);
  }, [fotoUsuario]);

  const cargarContador = useCallback(async () => {
    if (estado !== 'autenticado') return;

    try {
      const respuesta = await obtenerContadorNotificaciones();
      setContador(Number(respuesta.no_leidas) || 0);
    } catch {
      // Se conserva el último contador si ocurre un error temporal.
    }
  }, [estado]);

  useEffect(() => {
    if (estado !== 'autenticado') {
      setContador(0);
      return;
    }

    cargarContador();

    const intervalo = setInterval(
      cargarContador,
      INTERVALO_VERIFICAR_SESION_MS
    );

    const alVolver = () => {
      if (document.visibilityState === 'visible') {
        cargarContador();
      }
    };

    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', cargarContador);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', cargarContador);
    };
  }, [estado, cargarContador]);

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={21} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Gestiona tu información desde un solo lugar
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
          aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
          className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
        </button>

        <button
          type="button"
          onClick={() => navigate('/notificaciones')}
          aria-label={`Notificaciones: ${contador} sin leer`}
          title="Ver notificaciones"
          className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Bell size={19} />

          {contador > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
              {contador > 99 ? '99+' : contador}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => cerrarSesion('local')}
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950"
        >
          <LogOut size={18} />
          <span>Cerrar sesión</span>
        </button>

        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
          title={nombreUsuario || 'Mi perfil'}
        >
          {fotoUsuario && !errorFoto ? (
            <img
              src={fotoUsuario}
              alt="Foto de perfil"
              referrerPolicy="no-referrer"
              onError={() => setErrorFoto(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            inicialUsuario
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
