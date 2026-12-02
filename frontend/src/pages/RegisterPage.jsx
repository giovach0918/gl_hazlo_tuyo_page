import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * RegisterPage Component (/registro)
 * Formulario de registro de cliente conectado a POST /api/auth/registro vía AuthContext.
 * Destaca el beneficio del 10 % OFF en la primera compra.
 */
export default function RegisterPage() {
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/mi-cuenta';

  const [formData, setFormData] = useState({
    documento: '',
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: '',
    direccion: '',
    password: '',
    acepta_novedades: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorDetails([]);
    setSubmitting(true);

    try {
      await register({
        documento: formData.documento.trim(),
        nombres: formData.nombres.trim(),
        apellidos: formData.apellidos.trim(),
        correo: formData.correo.trim(),
        telefono: formData.telefono.trim() || undefined,
        direccion: formData.direccion.trim() || undefined,
        password: formData.password,
        acepta_novedades: formData.acepta_novedades,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || 'No fue posible completar el registro.');
      setErrorDetails(Array.isArray(err?.errors) ? err.errors : []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
      <nav
        aria-label="Migas de pan"
        className="mb-6 max-w-2xl mx-auto flex items-center flex-wrap gap-1.5 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-2 -ml-2 rounded-xl hover:text-marca-primario hover:bg-marca-primario/5 transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          Inicio
        </Link>
        <span aria-hidden="true" className="text-marca-gris/50">/</span>
        <span className="text-marca-negro font-bold px-1" aria-current="page">
          Crear Cuenta
        </span>
      </nav>

      <section
        aria-labelledby="register-title"
        className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-10 md:p-12"
      >
        <header className="text-center mb-8">
          <span className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-1.5 rounded-full text-xs font-corporativa font-black uppercase tracking-wider mb-3 shadow-sm">
            Beneficio de Bienvenida: 10 % OFF en tu primera compra
          </span>
          <h1
            id="register-title"
            className="text-2xl sm:text-3xl md:text-4xl font-corporativa font-black text-marca-negro tracking-tight"
          >
            Crea tu Cuenta en GL Hazlo Tuyo
          </h1>
          <div
            aria-hidden="true"
            className="h-1 w-20 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-3"
          />
          <p className="text-sm sm:text-base text-marca-gris max-w-lg mx-auto leading-relaxed">
            Regístrate en menos de un minuto para recibir automáticamente un <strong className="text-marca-negro font-bold">10 % de descuento</strong> en tu primer pedido y acceso a cupones exclusivos.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm shadow-sm"
          >
            <p className="font-bold">{error}</p>
            {errorDetails.length > 0 && (
              <ul className="mt-2 list-disc list-inside space-y-1 text-xs">
                {errorDetails.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="reg-nombres" className="text-sm font-bold text-marca-negro">
              Nombres *
            </label>
            <input
              id="reg-nombres"
              name="nombres"
              type="text"
              autoComplete="given-name"
              required
              minLength={2}
              maxLength={100}
              value={formData.nombres}
              onChange={handleChange}
              placeholder="Ej: Laura Camila"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="reg-apellidos" className="text-sm font-bold text-marca-negro">
              Apellidos *
            </label>
            <input
              id="reg-apellidos"
              name="apellidos"
              type="text"
              autoComplete="family-name"
              required
              minLength={2}
              maxLength={100}
              value={formData.apellidos}
              onChange={handleChange}
              placeholder="Ej: Martínez Gómez"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="reg-documento" className="text-sm font-bold text-marca-negro">
              Documento de identidad (CC / CE) *
            </label>
            <input
              id="reg-documento"
              name="documento"
              type="text"
              required
              minLength={5}
              maxLength={20}
              value={formData.documento}
              onChange={handleChange}
              placeholder="Ej: 1020304050"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="reg-telefono" className="text-sm font-bold text-marca-negro">
              Teléfono / WhatsApp
            </label>
            <input
              id="reg-telefono"
              name="telefono"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={formData.telefono}
              onChange={handleChange}
              placeholder="Ej: 3001234567"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="reg-correo" className="text-sm font-bold text-marca-negro">
              Correo electrónico *
            </label>
            <input
              id="reg-correo"
              name="correo"
              type="email"
              autoComplete="email"
              required
              maxLength={150}
              value={formData.correo}
              onChange={handleChange}
              placeholder="tu@correo.com"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="reg-direccion" className="text-sm font-bold text-marca-negro">
              Dirección de envío
            </label>
            <input
              id="reg-direccion"
              name="direccion"
              type="text"
              autoComplete="street-address"
              maxLength={255}
              value={formData.direccion}
              onChange={handleChange}
              placeholder="Ej: Calle 80 # 15-40 Apto 302, Bogotá"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="reg-password" className="text-sm font-bold text-marca-negro">
              Contraseña (mínimo 8 caracteres) *
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={100}
              value={formData.password}
              onChange={handleChange}
              placeholder="Mínimo 8 caracteres"
              className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-marca-negro placeholder:text-marca-gris/60 text-sm sm:text-base transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
            />
          </div>

          <div className="sm:col-span-2 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-marca-crema/50 border border-zinc-100 min-h-[48px]">
            <input
              id="reg-novedades"
              name="acepta_novedades"
              type="checkbox"
              checked={formData.acepta_novedades}
              onChange={handleChange}
              className="h-5 w-5 shrink-0 cursor-pointer accent-marca-primario rounded border-zinc-300 text-marca-primario focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            />
            <label
              htmlFor="reg-novedades"
              className="text-sm text-marca-gris font-medium cursor-pointer select-none min-h-[48px] min-w-[48px] flex items-center flex-1 py-1"
            >
              Deseo recibir promociones exclusivas y novedades de bienestar por correo.
            </label>
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] min-w-[48px] bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none text-white font-corporativa font-black py-4 px-6 rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.5)] active:scale-[0.99] transition-all duration-200 uppercase tracking-wider text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              {submitting ? 'Creando cuenta...' : 'Crear Cuenta y Activar 10 % OFF'}
            </button>
          </div>
        </form>

        <footer className="mt-8 pt-6 border-t border-zinc-100 text-center">
          <p className="text-sm text-marca-gris flex flex-col sm:flex-row items-center justify-center gap-2">
            <span>¿Ya tienes una cuenta?</span>
            <Link
              to="/login"
              state={{ from: location.state?.from }}
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 rounded-xl bg-marca-primario/10 hover:bg-marca-primario hover:text-white font-corporativa font-bold text-marca-primario transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              Inicia sesión aquí
            </Link>
          </p>
        </footer>
      </section>
    </div>
  );
}
