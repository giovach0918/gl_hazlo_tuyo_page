import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * SessionNoticeBanner Component
 * Banner global accesible y descartable cuando una sesión JWT expira (`expired`)
 * o una cuenta es suspendida (`suspended`) mientras el usuario navega páginas públicas o el checkout.
 * En `/login` se oculta para que LoginPage muestre su alerta integrada directamente sobre el formulario.
 */
export function SessionNoticeBanner() {
  const location = useLocation();

  let auth = null;
  try {
    auth = useAuth();
  } catch {
    return null;
  }

  const notice = auth?.sessionNotice || null;
  if (!notice || !notice.message) return null;
  if (location.pathname === '/login') return null;

  const isSuspended = notice.reason === 'suspended';

  return (
    <div
      role="alert"
      className={`border-b px-4 py-3 ${
        isSuspended
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-amber-50 border-amber-200 text-amber-950'
      }`}
    >
      <div className="container mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs sm:text-sm">
          <p className="font-corporativa font-black uppercase tracking-wider text-[11px]">
            {isSuspended ? 'Cuenta Suspendida' : 'Sesión Expirada'}
          </p>
          <p className="font-semibold">
            {notice.message}{' '}
            {!isSuspended && (
              <span className="font-normal opacity-85">
                Tu carrito de compras permanece guardado.
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isSuspended && (
            <Link
              to="/login"
              state={{ from: `${location.pathname}${location.search || ''}` }}
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 rounded-xl bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs uppercase tracking-wider shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
            >
              Iniciar Sesión
            </Link>
          )}
          <button
            type="button"
            onClick={() => auth?.dismissSessionNotice?.()}
            aria-label="Cerrar aviso de sesión"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white border border-current/20 text-xs font-corporativa font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}

export default SessionNoticeBanner;
