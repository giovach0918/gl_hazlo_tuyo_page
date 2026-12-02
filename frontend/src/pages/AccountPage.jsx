import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { orderService } from '../services/orderService';
import { formatCurrency } from '../utils/formatCurrency';

/**
 * AccountPage Component (/mi-cuenta)
 * Vista privada del cliente autenticado:
 * - Estado real del beneficio "10 % OFF 1.ª compra" (Disponible vs Ya utilizado)
 * - Edición de perfil (PUT /api/clientes/perfil)
 * - Cambio de contraseña (PUT /api/clientes/password)
 * - Historial de pedidos reales (GET /api/pedidos/mis-pedidos)
 */
export default function AccountPage() {
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    logout,
    updateProfile,
    changePassword,
  } = useAuth();
  const navigate = useNavigate();

  // Estado formulario perfil
  const [profileForm, setProfileForm] = useState({
    nombres: '',
    apellidos: '',
    telefono: '',
    direccion: '',
    acepta_novedades: true,
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // Estado formulario contraseña
  const [passwordForm, setPasswordForm] = useState({
    password_actual: '',
    password_nueva: '',
    confirmar_password: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  // Estado historial de pedidos
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  // Sincronizar formulario de perfil cuando carga el usuario
  useEffect(() => {
    if (!user) return;
    setProfileForm({
      nombres: user.nombres || '',
      apellidos: user.apellidos || '',
      telefono: user.telefono || '',
      direccion: user.direccion || '',
      acepta_novedades: Boolean(user.acepta_novedades),
    });
  }, [user]);

  // Cargar historial de pedidos desde GET /api/pedidos/mis-pedidos
  useEffect(() => {
    if (!isAuthenticated) return;
    let isMounted = true;

    const loadOrders = async () => {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const list = await orderService.getMyOrders();
        if (isMounted) {
          setOrders(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        if (isMounted) {
          setOrdersError(err?.message || 'No fue posible cargar tu historial de pedidos.');
        }
      } finally {
        if (isMounted) {
          setOrdersLoading(false);
        }
      }
    };

    loadOrders();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 py-16 flex justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-10 text-center">
          <p className="text-marca-gris font-corporativa font-bold">Cargando tu cuenta...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/mi-cuenta' }} replace />;
  }

  const welcomeAvailable = user?.descuento_bienvenida_usado === false;

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setProfileSaving(true);
    try {
      await updateProfile({
        nombres: profileForm.nombres.trim(),
        apellidos: profileForm.apellidos.trim(),
        telefono: profileForm.telefono.trim() || null,
        direccion: profileForm.direccion.trim() || null,
        acepta_novedades: profileForm.acepta_novedades,
      });
      setProfileMsg({ type: 'success', text: 'Perfil actualizado correctamente.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err?.message || 'No se pudo actualizar tu perfil.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (passwordForm.password_nueva !== passwordForm.confirmar_password) {
      setPasswordMsg({ type: 'error', text: 'La nueva contraseña y su confirmación no coinciden.' });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await changePassword({
        password_actual: passwordForm.password_actual,
        password_nueva: passwordForm.password_nueva,
      });
      setPasswordMsg({
        type: 'success',
        text: res?.message || 'Contraseña actualizada exitosamente.',
      });
      setPasswordForm({
        password_actual: '',
        password_nueva: '',
        confirmar_password: '',
      });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err?.message || 'No se pudo actualizar la contraseña.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 lg:py-14 max-w-5xl space-y-8">
      {/* Migas de pan */}
      <nav
        aria-label="Migas de pan"
        className="flex items-center flex-wrap gap-1.5 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-2 -ml-2 rounded-xl hover:text-marca-primario hover:bg-marca-primario/5 transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          Inicio
        </Link>
        <span aria-hidden="true" className="text-marca-gris/50">/</span>
        <span className="text-marca-negro font-bold px-1" aria-current="page">
          Mi Cuenta
        </span>
      </nav>

      {/* Cabecera de cuenta */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8">
        <div>
          <span className="inline-flex items-center bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3 py-1 rounded-full text-xs font-corporativa font-black uppercase tracking-wider mb-2">
            Área Privada de Cliente
          </span>
          <h1 className="text-2xl sm:text-3xl font-corporativa font-black text-marca-negro tracking-tight">
            Hola, {user?.nombres} {user?.apellidos}
          </h1>
          <p className="text-sm text-marca-gris mt-1 font-medium">
            {user?.correo} · Doc. {user?.documento}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-corporativa font-bold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 w-full sm:w-fit"
        >
          Cerrar Sesión
        </button>
      </header>

      {/* Tarjeta de estado del beneficio 10 % OFF 1.ª compra */}
      <section
        aria-labelledby="welcome-benefit-title"
        className={`bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 ${
          welcomeAvailable
            ? 'border-emerald-300 ring-4 ring-emerald-500/10'
            : 'border-zinc-100'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <h2
              id="welcome-benefit-title"
              className="text-lg sm:text-xl font-corporativa font-black text-marca-negro"
            >
              Beneficio: 10 % OFF en tu 1.ª compra
            </h2>
            <span
              className={`px-3.5 py-1 rounded-full text-xs font-corporativa font-black uppercase tracking-wider ${
                welcomeAvailable
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-marca-crema border border-zinc-200 text-marca-gris'
              }`}
            >
              {welcomeAvailable ? 'Disponible' : 'Ya utilizado'}
            </span>
          </div>
          <p className="text-sm text-marca-gris leading-relaxed max-w-2xl">
            {welcomeAvailable
              ? 'Tu descuento de bienvenida está activo y se aplicará automáticamente al finalizar tu primera compra (no acumulable con otros cupones; siempre se aplicará el mayor descuento).'
              : 'Ya disfrutaste tu descuento de bienvenida de primera compra. Sigue aprovechando nuestros cupones promocionales exclusivos para clientes registrados.'}
          </p>
        </div>

        {welcomeAvailable && (
          <Link
            to="/checkout"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3.5 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.5)] transition-all whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario w-full md:w-auto"
          >
            Usar en Checkout
          </Link>
        )}
      </section>

      {/* Grid de Formularios: Perfil y Seguridad */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Perfil editable */}
        <section
          aria-labelledby="profile-section-title"
          className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8"
        >
          <h2
            id="profile-section-title"
            className="text-xl font-corporativa font-black text-marca-negro mb-6 border-l-4 border-marca-primario pl-3"
          >
            Datos de mi Perfil
          </h2>

          {profileMsg.text && (
            <div
              role="status"
              className={`mb-5 p-4 rounded-2xl text-sm font-semibold border ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="acc-nombres" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                  Nombres
                </label>
                <input
                  id="acc-nombres"
                  type="text"
                  required
                  value={profileForm.nombres}
                  onChange={(e) => setProfileForm((p) => ({ ...p, nombres: e.target.value }))}
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="acc-apellidos" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                  Apellidos
                </label>
                <input
                  id="acc-apellidos"
                  type="text"
                  required
                  value={profileForm.apellidos}
                  onChange={(e) => setProfileForm((p) => ({ ...p, apellidos: e.target.value }))}
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="acc-telefono" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                Teléfono
              </label>
              <input
                id="acc-telefono"
                type="tel"
                value={profileForm.telefono}
                onChange={(e) => setProfileForm((p) => ({ ...p, telefono: e.target.value }))}
                placeholder="Ej: 3001234567"
                className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="acc-direccion" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                Dirección de Envío
              </label>
              <input
                id="acc-direccion"
                type="text"
                value={profileForm.direccion}
                onChange={(e) => setProfileForm((p) => ({ ...p, direccion: e.target.value }))}
                placeholder="Dirección principal de entrega"
                className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
              />
            </div>

            <div className="flex items-center gap-3 px-4 py-1 rounded-xl bg-marca-crema/50 border border-zinc-100 min-h-[48px]">
              <input
                id="acc-novedades"
                type="checkbox"
                checked={profileForm.acepta_novedades}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, acepta_novedades: e.target.checked }))
                }
                className="h-5 w-5 shrink-0 cursor-pointer accent-marca-primario rounded border-zinc-300 text-marca-primario focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
              />
              <label
                htmlFor="acc-novedades"
                className="text-sm text-marca-gris font-medium cursor-pointer select-none min-h-[48px] min-w-[48px] flex items-center flex-1 py-1"
              >
                Recibir novedades y ofertas por correo
              </label>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="mt-2 w-full min-h-[48px] min-w-[48px] bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider py-3.5 px-6 rounded-xl shadow-[0_4px_15px_rgba(46,47,220,0.3)] hover:shadow-[0_6px_20px_rgba(46,47,220,0.45)] active:scale-[0.99] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              {profileSaving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </form>
        </section>

        {/* Cambio de contraseña */}
        <section
          aria-labelledby="password-section-title"
          className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8"
        >
          <h2
            id="password-section-title"
            className="text-xl font-corporativa font-black text-marca-negro mb-6 border-l-4 border-marca-primario pl-3"
          >
            Cambiar Contraseña
          </h2>

          {passwordMsg.text && (
            <div
              role="status"
              className={`mb-5 p-4 rounded-2xl text-sm font-semibold border ${
                passwordMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {passwordMsg.text}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pass-actual" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                Contraseña actual
              </label>
              <input
                id="pass-actual"
                type="password"
                required
                autoComplete="current-password"
                value={passwordForm.password_actual}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, password_actual: e.target.value }))
                }
                className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pass-nueva" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                Nueva contraseña (mínimo 8 caracteres)
              </label>
              <input
                id="pass-nueva"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={passwordForm.password_nueva}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, password_nueva: e.target.value }))
                }
                className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pass-confirm" className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                Confirmar nueva contraseña
              </label>
              <input
                id="pass-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={passwordForm.confirmar_password}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, confirmar_password: e.target.value }))
                }
                className="w-full min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
              />
            </div>

            <button
              type="submit"
              disabled={passwordSaving}
              className="mt-2 w-full min-h-[48px] min-w-[48px] bg-[#0A0B26] hover:bg-marca-primario disabled:opacity-50 disabled:cursor-not-allowed text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider py-3.5 px-6 rounded-xl shadow-md active:scale-[0.99] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              {passwordSaving ? 'Actualizando...' : 'Actualizar Contraseña'}
            </button>
          </form>
        </section>
      </div>

      {/* Historial de Pedidos */}
      <section
        aria-labelledby="orders-history-title"
        className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <h2
            id="orders-history-title"
            className="text-xl font-corporativa font-black text-marca-negro border-l-4 border-marca-primario pl-3"
          >
            Historial de Pedidos
          </h2>
          <Link
            to="/soporte-rastreo"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 rounded-xl bg-marca-primario/10 hover:bg-marca-primario hover:text-white text-xs sm:text-sm font-corporativa font-bold text-marca-primario transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario w-fit"
          >
            Ir al rastreador →
          </Link>
        </div>

        {ordersLoading ? (
          <p className="text-sm text-marca-gris py-8 text-center font-medium">Cargando tus pedidos...</p>
        ) : ordersError ? (
          <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold">
            {ordersError}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-marca-crema/50 border border-zinc-100 space-y-4">
            <p className="text-marca-gris font-medium">Aún no has realizado ningún pedido.</p>
            <Link
              to="/"
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_15px_rgba(46,47,220,0.3)] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              Explorar Catálogo
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <li
                key={order.id_pedido || order.codigo_guia}
                className="bg-marca-crema/40 border border-zinc-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white hover:border-marca-primario/30 hover:shadow-md transition-all duration-200"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-black text-marca-negro text-base">
                      {order.codigo_guia}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-marca-primario/10 border border-marca-primario/20 text-marca-primario">
                      {order.estado}
                    </span>
                    {order.porcentaje_descuento > 0 && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                        -{order.porcentaje_descuento}% ({order.tipo_descuento === 'primera_compra' ? 'Bienvenida' : order.codigo_cupon || 'Cupón'})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-marca-gris font-medium">
                    Fecha: {formatDate(order.fecha_orden)} · {order.detalles?.length || 0}{' '}
                    {(order.detalles?.length || 0) === 1 ? 'artículo' : 'artículos'}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-200/60">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-marca-gris font-medium">Total</p>
                    <p className="text-lg font-corporativa font-black text-marca-primario">
                      {formatCurrency(order.total)}
                    </p>
                  </div>
                  <Link
                    to={`/soporte-rastreo?guia=${encodeURIComponent(order.codigo_guia)}`}
                    className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl border-2 border-marca-primario/30 bg-white text-marca-primario hover:bg-marca-primario hover:text-white hover:border-marca-primario font-corporativa font-bold text-xs uppercase tracking-wider transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
                  >
                    Rastrear
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
