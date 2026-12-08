import React, { useState, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { consumeAuthFlashNotice } from '../services/apiClient';

/**
 * LoginPage Component (/login)
 * Formulario semántico de inicio de sesión conectado a AuthContext.
 * - Respeta `location.state.from` para redirigir de vuelta al flujo previo (ej. /checkout, /mi-cuenta o /admin).
 * - Diferencia avisos de sesión vencida (401), bloqueo anti-fuerza bruta (429) y cuentas suspendidas (403).
 */
export default function LoginPage() {
  const {
    user,
    login,
    isAuthenticated,
    loading: authLoading,
    sessionNotice,
    dismissSessionNotice,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const explicitFrom = location.state?.from || null;

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [errorReason, setErrorReason] = useState(null);

  useEffect(() => {
    const flash = consumeAuthFlashNotice();
    if (flash?.message) {
      setError(flash.message);
      setErrorReason(flash.reason);
      setErrorStatus(flash.reason === 'suspended' ? 403 : 401);
      return;
    }
    if (sessionNotice?.message) {
      setError(sessionNotice.message);
      setErrorReason(sessionNotice.reason);
      setErrorStatus(sessionNotice.reason === 'suspended' ? 403 : 401);
    }
  }, [sessionNotice]);

  const resolveRedirectTarget = (targetUser) => {
    if (explicitFrom) return explicitFrom;
    if (targetUser?.rol === 'admin' || targetUser?.rol === 'despachador') {
      return '/admin';
    }
    return '/mi-cuenta';
  };

  if (!authLoading && isAuthenticated) {
    return <Navigate to={resolveRedirectTarget(user)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorStatus(null);
    setErrorReason(null);
    dismissSessionNotice?.();
    setSubmitting(true);

    try {
      const result = await login({
        correo: correo.trim(),
        password,
      });
      navigate(resolveRedirectTarget(result?.cliente), { replace: true });
    } catch (err) {
      setErrorStatus(err?.status || null);
      setErrorReason(err?.status === 403 ? 'suspended' : err?.status === 429 ? 'lockout' : 'credentials');
      setError(err?.message || 'No se pudo iniciar sesión. Verifica tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLockoutError = errorStatus === 429 || errorReason === 'lockout';
  const isSuspendedError = errorStatus === 403 || errorReason === 'suspended';
  const isExpiredSessionNotice = errorReason === 'expired';

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
      <nav
        aria-label="Migas de pan"
        className="mb-6 max-w-md mx-auto flex items-center flex-wrap gap-1.5 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-2 -ml-2 rounded-xl hover:text-marca-primario hover:bg-marca-primario/5 transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          Inicio
        </Link>
        <span aria-hidden="true" className="text-marca-gris/50">/</span>
        <span className="text-marca-negro font-bold px-1" aria-current="page">
          Iniciar Sesión
        </span>
      </nav>

      <section
        aria-labelledby="login-title"
        className="max-w-md mx-auto bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-10"
      >
        <header className="text-center mb-8">
          <span className="inline-flex items-center gap-2 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-corporativa font-black uppercase tracking-wider mb-3">
            Mi Cuenta GL
          </span>
          <h1
            id="login-title"
            className="text-2xl sm:text-3xl font-corporativa font-black text-marca-negro tracking-tight"
          >
            Iniciar Sesión
          </h1>
          <div
            aria-hidden="true"
            className="h-1 w-16 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-3"
          />
          <p className="text-sm text-marca-gris leading-relaxed">
            Accede a tu historial de pedidos, gestiona tus direcciones guardadas y aprovecha tu 10 % OFF de bienvenida.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className={`mb-6 p-4 rounded-2xl border text-sm shadow-sm space-y-1 ${
              isExpiredSessionNotice
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : isLockoutError
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : isSuspendedError
                    ? 'bg-red-50 border-red-300 text-red-900'
                    : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {(isExpiredSessionNotice || isLockoutError || isSuspendedError) && (
              <p className="text-[11px] font-corporativa font-black uppercase tracking-wider">
                {isExpiredSessionNotice
                  ? 'Sesión Expirada'
                  : isLockoutError
                    ? 'Protección Temporal de Seguridad'
                    : 'Cuenta Suspendida'}
              </p>
            )}
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <label htmlFor="login-correo" className="text-sm font-bold text-marca-negro">
              Correo electrónico
            </label>
            <input
              id="login-correo"
              name="correo"
              type="email"
              required
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro text-sm sm:text-base placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="login-password" className="text-sm font-bold text-marca-negro">
              Contraseña
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro text-sm sm:text-base placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full min-h-[48px] min-w-[48px] bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-corporativa font-black py-3.5 px-6 rounded-xl shadow-[0_4px_15px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_20px_rgba(46,47,220,0.5)] active:scale-[0.98] transition-all duration-200 uppercase tracking-wider text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
          >
            {submitting ? 'Ingresando...' : 'Ingresar a mi Cuenta'}
          </button>
        </form>

        <footer className="mt-8 pt-6 border-t border-zinc-100 text-center space-y-2">
          <p className="text-sm text-marca-gris">¿Aún no tienes cuenta en GL Hazlo Tuyo?</p>
          <Link
            to="/registro"
            state={explicitFrom ? { from: explicitFrom } : undefined}
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-corporativa font-black text-xs sm:text-sm uppercase tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            Crear cuenta y obtener 10 % OFF
          </Link>
        </footer>
      </section>
    </div>
  );
}
