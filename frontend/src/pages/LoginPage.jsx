import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * LoginPage Component (/login)
 * Formulario semántico de inicio de sesión conectado a AuthContext.
 * Respeta `location.state.from` para redirigir de vuelta al flujo previo (ej. /checkout).
 */
export default function LoginPage() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/mi-cuenta';

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({
        correo: correo.trim(),
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión. Verifica tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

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
            Accede a tu historial de pedidos, guarda tus datos de envío y aprovecha tu 10 % OFF de bienvenida.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold shadow-sm"
          >
            {error}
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
              autoComplete="email"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !correo.trim() || !password}
            className="w-full min-h-[48px] min-w-[48px] mt-1 bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none text-white font-corporativa font-black py-3.5 px-6 rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.5)] active:scale-[0.99] transition-all duration-200 uppercase tracking-wider text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
          >
            {submitting ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>

        <footer className="mt-8 pt-6 border-t border-zinc-100 text-center">
          <p className="text-sm text-marca-gris flex flex-col sm:flex-row items-center justify-center gap-2">
            <span>¿Aún no tienes cuenta?</span>
            <Link
              to="/registro"
              state={{ from: location.state?.from }}
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 rounded-xl bg-marca-primario/10 hover:bg-marca-primario hover:text-white font-corporativa font-bold text-marca-primario transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              Regístrate y obtén 10 % OFF
            </Link>
          </p>
        </footer>
      </section>
    </div>
  );
}
