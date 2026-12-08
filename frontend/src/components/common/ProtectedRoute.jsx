import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * ProtectedRoute Component
 * Guarda declarativa de rutas privadas y control de acceso basado en roles (RBAC) en React Router v6.
 *
 * - Mientras `loading === true` (hidratación JWT inicial), muestra un estado de carga accesible sin CLS.
 * - Si `!isAuthenticated`, redirige a `/login` preservando `state.from` para retorno transparente.
 * - Si `allowedRoles` está definido y el rol del usuario no pertenece a la lista, muestra una vista 403 clara.
 *
 * @param {{
 *   children: React.ReactNode,
 *   allowedRoles?: Array<'cliente' | 'despachador' | 'admin'>
 * }} props
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 flex justify-center">
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-10 text-center space-y-3"
        >
          <div
            aria-hidden="true"
            className="w-10 h-10 mx-auto rounded-full border-4 border-marca-primario/20 border-t-marca-primario animate-spin"
          />
          <p className="text-marca-negro font-corporativa font-black text-base">
            Verificando tu sesión segura...
          </p>
          <p className="text-xs text-marca-gris">Conectando con GL Hazlo Tuyo</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search || ''}` }}
        replace
      />
    );
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const currentRole = user?.rol || 'cliente';
    if (!allowedRoles.includes(currentRole)) {
      return (
        <div className="container mx-auto px-4 py-14 sm:py-20 max-w-xl">
          <section
            aria-labelledby="forbidden-access-title"
            className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-red-200 p-8 sm:p-10 text-center space-y-5"
          >
            <span className="inline-flex items-center bg-red-50 text-red-700 border border-red-200 px-3.5 py-1.5 rounded-full text-xs font-corporativa font-black uppercase tracking-wider">
              Acceso Restringido · Código 403
            </span>
            <h1
              id="forbidden-access-title"
              className="text-2xl sm:text-3xl font-corporativa font-black text-marca-negro tracking-tight"
            >
              No tienes permisos para acceder a esta sección
            </h1>
            <p className="text-sm text-marca-gris leading-relaxed">
              Esta vista operativa está reservada para perfiles autorizados (
              <strong className="text-marca-negro font-bold">{allowedRoles.join(' / ')}</strong>).
              Tu sesión actual tiene rol{' '}
              <strong className="text-marca-primario font-bold uppercase">{currentRole}</strong>.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                to="/mi-cuenta"
                className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
              >
                Ir a Mi Cuenta
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3 bg-white border-2 border-zinc-200 hover:border-marca-primario hover:text-marca-primario text-marca-negro font-corporativa font-bold text-xs sm:text-sm rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
              >
                Volver a la Tienda
              </Link>
            </div>
          </section>
        </div>
      );
    }
  }

  return children;
}

export default ProtectedRoute;
