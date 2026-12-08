import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { couponService } from '../services/couponService';
import { orderService } from '../services/orderService';
import { addressService } from '../services/addressService';
import { formatCurrency } from '../utils/formatCurrency';

/**
 * CheckoutPage Component (/checkout)
 * Flujo completo de compra Pago Contra Entrega:
 * - Elección explícita entre Invitado o Iniciar sesión / Registrarse (10 % OFF 1.ª compra)
 * - Formulario de envío prellenado automáticamente si el usuario está autenticado
 * - Validación de cupón en vivo contra POST /api/cupones/validar (sin acumular 10 % + cupón)
 * - Creación de pedido en POST /api/pedidos, limpieza de carrito, refreshProfile() y confirmación con codigo_guia real
 */
export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, isAuthenticated, refreshProfile } = useAuth();

  // Modo de compra para visitantes no autenticados ('guest' | 'auth')
  const [guestChoice, setGuestChoice] = useState('guest');

  // Datos obligatorios de envío
  const [shipping, setShipping] = useState({
    nombre_destinatario: '',
    documento_destinatario: '',
    telefono_contacto: '',
    correo_contacto: '',
    direccion_envio: '',
  });

  // Libreta de direcciones guardadas (clientes autenticados)
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [saveNewAddressToBook, setSaveNewAddressToBook] = useState(false);
  const [newAddressTag, setNewAddressTag] = useState('Casa');
  const [newAddressCity, setNewAddressCity] = useState('Bogotá');
  const [newAddressDept, setNewAddressDept] = useState('Bogotá D.C.');

  // Cupones promocionales
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [couponValidation, setCouponValidation] = useState(null);

  // Estado de envío del pedido y confirmación
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderErrorDetails, setOrderErrorDetails] = useState([]);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const welcomeAvailable = Boolean(isAuthenticated && user?.descuento_bienvenida_usado === false);

  // Prellenar automáticamente datos de envío y cargar libreta cuando el usuario está autenticado
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setSavedAddresses([]);
      setSelectedAddressId(null);
      return;
    }

    let isMounted = true;

    setShipping((prev) => ({
      nombre_destinatario:
        prev.nombre_destinatario || `${user.nombres || ''} ${user.apellidos || ''}`.trim(),
      documento_destinatario: prev.documento_destinatario || user.documento || '',
      telefono_contacto: prev.telefono_contacto || user.telefono || '',
      correo_contacto: prev.correo_contacto || user.correo || '',
      direccion_envio: prev.direccion_envio || user.direccion || '',
    }));

    addressService
      .getMyAddresses()
      .then((list) => {
        if (!isMounted || !Array.isArray(list)) return;
        setSavedAddresses(list);
        const principal = list.find((a) => a.es_principal) || list[0] || null;
        if (principal) {
          setSelectedAddressId(principal.id_direccion);
          setShipping((prev) => ({
            ...prev,
            nombre_destinatario: principal.nombre_destinatario || prev.nombre_destinatario,
            telefono_contacto: principal.telefono_contacto || prev.telefono_contacto,
            direccion_envio: principal.direccion_formateada || principal.direccion_linea || prev.direccion_envio,
          }));
        }
      })
      .catch(() => {
        // Silencioso: el formulario manual sigue operativo
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user]);

  const handleSelectSavedAddress = (addr) => {
    if (!addr) {
      setSelectedAddressId('new');
      setShipping((prev) => ({
        ...prev,
        direccion_envio: '',
      }));
      return;
    }
    setSelectedAddressId(addr.id_direccion);
    setSaveNewAddressToBook(false);
    setShipping((prev) => ({
      ...prev,
      nombre_destinatario: addr.nombre_destinatario || prev.nombre_destinatario,
      telefono_contacto: addr.telefono_contacto || prev.telefono_contacto,
      direccion_envio: addr.direccion_formateada || addr.direccion_linea || '',
    }));
  };

  // Resetear validación de cupón si cambia el subtotal del carrito
  useEffect(() => {
    setCouponValidation(null);
    setCouponError('');
  }, [subtotal, isAuthenticated]);

  const orderItemsPayload = useMemo(
    () =>
      items.map((item) => ({
        sku_producto: item.sku_producto || String(item.id || '').toUpperCase(),
        cantidad: Number(item.quantity) || 1,
        variante: item.variant || 'Estándar',
      })),
    [items]
  );

  // Validar cupón en vivo contra POST /api/cupones/validar
  const handleValidateCoupon = async (codeOverride) => {
    const codeToTest = String(codeOverride ?? couponInput).trim().toUpperCase();
    if (!codeToTest) {
      setCouponError('Ingresa un código de cupón para validar.');
      return;
    }

    setCouponLoading(true);
    setCouponError('');
    setCouponValidation(null);

    try {
      const result = await couponService.validateCoupon({
        codigo: codeToTest,
        subtotal,
        items: orderItemsPayload,
      });
      setCouponInput(codeToTest);
      setCouponValidation(result);
    } catch (err) {
      setCouponValidation(null);
      setCouponError(err?.message || 'El cupón ingresado no es válido.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponInput('');
    setCouponValidation(null);
    setCouponError('');
  };

  const handleShippingChange = (e) => {
    const { name, value } = e.target;
    if (name === 'direccion_envio' && selectedAddressId && selectedAddressId !== 'new') {
      setSelectedAddressId('new');
    }
    setShipping((prev) => ({ ...prev, [name]: value }));
  };

  // Cálculo informativo del resumen (la autoridad definitiva siempre es el servidor)
  const summaryPricing = useMemo(() => {
    if (couponValidation?.valido) {
      const evalSubtotal =
        couponValidation.subtotal_evaluado !== null &&
        couponValidation.subtotal_evaluado !== undefined
          ? Number(couponValidation.subtotal_evaluado)
          : subtotal;
      const discount = Number(couponValidation.descuento_estimado ?? 0);
      const total =
        couponValidation.total_estimado !== null && couponValidation.total_estimado !== undefined
          ? Number(couponValidation.total_estimado)
          : Math.max(0, evalSubtotal - discount);

      return {
        subtotal: evalSubtotal,
        discount,
        percent: Number(couponValidation.porcentaje_aplicable ?? 0),
        type: couponValidation.tipo_descuento_aplicable,
        total,
        label:
          couponValidation.tipo_descuento_aplicable === 'primera_compra'
            ? '10 % OFF Primera Compra'
            : `Cupón ${couponValidation.cupon?.codigo || couponInput}`,
      };
    }

    if (welcomeAvailable) {
      const discount = Math.round(subtotal * 0.1);
      return {
        subtotal,
        discount,
        percent: 10,
        type: 'primera_compra',
        total: Math.max(0, subtotal - discount),
        label: '10 % OFF Primera Compra (automático)',
      };
    }

    return {
      subtotal,
      discount: 0,
      percent: 0,
      type: 'ninguno',
      total: subtotal,
      label: '',
    };
  }, [couponValidation, welcomeAvailable, subtotal, couponInput]);

  // Enviar pedido real a POST /api/pedidos
  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    setOrderError('');
    setOrderErrorDetails([]);
    setSubmitting(true);

    try {
      let resolvedIdDireccion =
        isAuthenticated && selectedAddressId && selectedAddressId !== 'new'
          ? Number(selectedAddressId)
          : null;

      if (
        isAuthenticated &&
        (!resolvedIdDireccion || selectedAddressId === 'new') &&
        saveNewAddressToBook &&
        shipping.direccion_envio.trim().length >= 5
      ) {
        try {
          const createdAddr = await addressService.createAddress({
            etiqueta: newAddressTag,
            nombre_destinatario: shipping.nombre_destinatario.trim(),
            telefono_contacto: shipping.telefono_contacto.trim(),
            departamento: newAddressDept.trim() || 'Colombia',
            ciudad: newAddressCity.trim() || 'Principal',
            direccion_linea: shipping.direccion_envio.trim().slice(0, 200),
            es_principal: savedAddresses.length === 0,
          });
          if (createdAddr?.id_direccion) {
            resolvedIdDireccion = Number(createdAddr.id_direccion);
          }
        } catch {
          // Si ya alcanzó el límite de libreta, continuar igualmente con el pedido
        }
      }

      const payload = {
        items: orderItemsPayload,
        nombre_destinatario: shipping.nombre_destinatario.trim(),
        documento_destinatario: shipping.documento_destinatario.trim(),
        telefono_contacto: shipping.telefono_contacto.trim(),
        correo_contacto: shipping.correo_contacto.trim(),
        direccion_envio: shipping.direccion_envio.trim(),
      };

      if (resolvedIdDireccion) {
        payload.id_direccion = resolvedIdDireccion;
      }

      if (couponValidation?.valido && couponValidation?.cupon?.codigo) {
        payload.codigo_cupon = couponValidation.cupon.codigo;
      }

      const created = await orderService.createOrder(payload);
      setConfirmedOrder(created);
      clearCart();

      if (isAuthenticated) {
        refreshProfile().catch(() => {
          // No bloquear la confirmación si falla el refresco silencioso
        });
      }
    } catch (err) {
      setOrderError(err?.message || 'No fue posible registrar tu pedido. Intenta nuevamente.');
      setOrderErrorDetails(Array.isArray(err?.errors) ? err.errors : []);
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // PANTALLA DE CONFIRMACIÓN DE PEDIDO (POST /api/pedidos exitoso)
  // =========================================================================
  if (confirmedOrder) {
    return (
      <div className="container mx-auto px-4 py-10 sm:py-14 lg:py-20 max-w-2xl">
        <section
          aria-labelledby="order-confirmed-title"
          className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-10 md:p-12 text-center space-y-6"
        >
          <div
            aria-hidden="true"
            className="w-20 h-20 mx-auto rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-sm"
          >
            <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <div>
            <span className="inline-block bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-corporativa font-black uppercase tracking-wider px-4 py-1.5 rounded-full mb-3">
              Pedido Confirmado — Pago Contra Entrega
            </span>
            <h1
              id="order-confirmed-title"
              className="text-2xl sm:text-3xl md:text-4xl font-corporativa font-black text-marca-negro tracking-tight"
            >
              ¡Gracias por tu compra!
            </h1>
            <div
              aria-hidden="true"
              className="h-1 w-20 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-3"
            />
            <p className="text-sm sm:text-base text-marca-gris leading-relaxed max-w-lg mx-auto">
              Tu pedido ha sido registrado exitosamente en nuestro sistema. Guarda tu número de guía para hacer seguimiento en cualquier momento.
            </p>
          </div>

          <div className="bg-marca-crema rounded-2xl border border-marca-primario/20 p-6 space-y-2 shadow-inner">
            <p className="text-xs font-corporativa font-bold uppercase tracking-wider text-marca-gris">
              Código de Guía Oficial
            </p>
            <p className="text-2xl sm:text-3xl font-mono font-black text-marca-primario tracking-wider break-all">
              {confirmedOrder.codigo_guia}
            </p>
            <p className="text-xs text-marca-gris">
              Estado actual: <strong className="text-marca-negro font-bold">{confirmedOrder.estado}</strong>
            </p>
          </div>

          <div className="text-left bg-marca-crema/40 rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-2.5 text-sm">
            <div className="flex justify-between text-marca-gris">
              <span>Subtotal:</span>
              <span className="font-bold text-marca-negro">
                {formatCurrency(confirmedOrder.subtotal)}
              </span>
            </div>
            {confirmedOrder.descuento_aplicado > 0 && (
              <div className="flex justify-between text-emerald-800 font-bold">
                <span>
                  Descuento ({confirmedOrder.porcentaje_descuento}%{' '}
                  {confirmedOrder.tipo_descuento === 'primera_compra'
                    ? 'Primera Compra'
                    : confirmedOrder.codigo_cupon || 'Cupón'}
                  ):
                </span>
                <span>-{formatCurrency(confirmedOrder.descuento_aplicado)}</span>
              </div>
            )}
            <div className="flex justify-between text-marca-gris">
              <span>Envío a todo Colombia:</span>
              <span className="font-bold text-emerald-700 uppercase text-xs">Gratis</span>
            </div>
            <div className="flex justify-between items-baseline text-base font-corporativa font-black text-marca-negro pt-3 border-t border-zinc-200">
              <span>Total a pagar Contra Entrega:</span>
              <span className="text-xl text-marca-primario">{formatCurrency(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              to={`/soporte-rastreo?guia=${encodeURIComponent(confirmedOrder.codigo_guia)}`}
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3.5 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.5)] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              Rastrear mi Pedido
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-6 py-3.5 bg-white border-2 border-zinc-200 hover:border-marca-primario hover:text-marca-primario text-marca-negro font-corporativa font-bold text-sm rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              Seguir Comprando
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // ESTADO DE CARRITO VACÍO
  // =========================================================================
  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-14 sm:py-20 max-w-xl text-center">
        <section className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-12 space-y-5 flex flex-col items-center">
          <span className="inline-flex items-center bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-corporativa font-black uppercase tracking-wider">
            Checkout GL
          </span>
          <h1 className="text-2xl sm:text-3xl font-corporativa font-black text-marca-negro tracking-tight">
            Tu carrito está vacío
          </h1>
          <div
            aria-hidden="true"
            className="h-1 w-20 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto"
          />
          <p className="text-marca-gris text-sm sm:text-base leading-relaxed max-w-md">
            Agrega productos al carrito antes de continuar al checkout.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-8 py-4 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.35)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.5)] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
          >
            Explorar Catálogo
          </Link>
        </section>
      </div>
    );
  }

  // =========================================================================
  // CHECKOUT PRINCIPAL
  // =========================================================================
  return (
    <div className="container mx-auto px-4 py-8 lg:py-14 max-w-6xl">
      <nav
        aria-label="Migas de pan"
        className="mb-6 flex items-center flex-wrap gap-1.5 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-2 -ml-2 rounded-xl hover:text-marca-primario hover:bg-marca-primario/5 transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          Inicio
        </Link>
        <span aria-hidden="true" className="text-marca-gris/50">/</span>
        <span className="text-marca-negro font-bold px-1" aria-current="page">
          Finalizar Compra (Checkout)
        </span>
      </nav>

      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3 py-1 rounded-full text-xs font-corporativa font-black uppercase tracking-wider mb-2.5">
          Pago 100 % Contra Entrega
        </span>
        <h1 className="text-3xl sm:text-4xl font-corporativa font-black text-marca-negro tracking-tight">
          Finalizar Compra
        </h1>
        <p className="text-marca-gris text-sm sm:text-base mt-1 font-medium">
          Envío gratis a todo Colombia · Pago seguro al recibir tu pedido en casa
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna Izquierda: Modalidad + Datos de Envío */}
        <div className="lg:col-span-7 space-y-6">
          {/* Bloque Invitado vs Registrado */}
          {!isAuthenticated ? (
            <section
              aria-labelledby="checkout-mode-title"
              className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2
                  id="checkout-mode-title"
                  className="text-lg sm:text-xl font-corporativa font-black text-marca-negro border-l-4 border-marca-primario pl-3"
                >
                  1. ¿Cómo deseas comprar hoy?
                </h2>
                <p className="text-xs sm:text-sm text-marca-gris pl-4">
                  Elige compra rápida como invitado o activa tu descuento de bienvenida.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                <button
                  type="button"
                  onClick={() => setGuestChoice('guest')}
                  aria-pressed={guestChoice === 'guest'}
                  className={`flex flex-col justify-between text-left p-5 rounded-2xl border-2 transition-all duration-200 min-h-[48px] min-w-[48px] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario ${
                    guestChoice === 'guest'
                      ? 'border-marca-primario bg-marca-primario/[0.06] shadow-md ring-2 ring-marca-primario/15'
                      : 'border-zinc-200 bg-marca-crema/40 hover:bg-white hover:border-marca-gris/40 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-block bg-white border border-zinc-200 text-marca-gris text-[10px] font-corporativa font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                        Compra Rápida
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          guestChoice === 'guest'
                            ? 'border-marca-primario bg-marca-primario text-white'
                            : 'border-marca-gris/40 bg-white'
                        }`}
                      >
                        {guestChoice === 'guest' && <span className="w-2 h-2 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="font-corporativa font-black text-sm sm:text-base text-marca-negro leading-snug">
                      Comprar sin registrarme (invitado)
                    </p>
                  </div>
                  <p className="text-xs text-marca-gris mt-2.5 leading-relaxed">
                    Compra directa solo con tus datos de envío. Puedes usar cupones públicos vigentes.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setGuestChoice('auth')}
                  aria-pressed={guestChoice === 'auth'}
                  className={`flex flex-col justify-between text-left p-5 rounded-2xl border-2 transition-all duration-200 min-h-[48px] min-w-[48px] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario ${
                    guestChoice === 'auth'
                      ? 'border-emerald-600 bg-gradient-to-br from-emerald-50/90 via-white to-marca-primario/[0.06] shadow-lg ring-2 ring-emerald-500/25'
                      : 'border-emerald-300 bg-gradient-to-br from-emerald-50/60 via-white to-marca-primario/[0.03] hover:border-emerald-500 hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-block bg-emerald-700 text-white text-[10px] font-corporativa font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                        ★ 10 % OFF 1.ª compra
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          guestChoice === 'auth'
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-emerald-400 bg-white'
                        }`}
                      >
                        {guestChoice === 'auth' && <span className="w-2 h-2 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="font-corporativa font-black text-sm sm:text-base text-marca-negro leading-snug">
                      Iniciar sesión / Registrarme para 10 % OFF en mi primera compra
                    </p>
                  </div>
                  <p className="text-xs text-marca-gris mt-2.5 leading-relaxed">
                    Ahorra automáticamente <strong className="text-emerald-800 font-bold">{formatCurrency(Math.round(subtotal * 0.1))}</strong> hoy y desbloquea cupones exclusivos.
                  </p>
                </button>
              </div>

              {guestChoice === 'auth' && (
                <div className="bg-marca-crema/80 border border-emerald-300 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <p className="text-xs sm:text-sm text-marca-negro font-medium leading-relaxed">
                    Inicia sesión o crea tu cuenta en segundos. <span className="text-marca-gris">Al volver, tu carrito seguirá intacto aquí con tu 10 % OFF listo.</span>
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full sm:w-auto">
                    <Link
                      to="/login"
                      state={{ from: '/checkout' }}
                      className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_4px_15px_rgba(46,47,220,0.3)] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
                    >
                      Iniciar Sesión
                    </Link>
                    <Link
                      to="/registro"
                      state={{ from: '/checkout' }}
                      className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-corporativa font-black text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-700"
                    >
                      Registrarme (10 % OFF)
                    </Link>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm sm:text-base font-corporativa font-black text-marca-negro">
                  Comprando como {user?.nombres} {user?.apellidos}
                </p>
                <p className="text-xs text-marca-gris font-medium">{user?.correo}</p>
              </div>
              {welcomeAvailable ? (
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-corporativa font-black uppercase tracking-wider shadow-sm w-fit">
                  10 % OFF 1.ª compra activo
                </span>
              ) : (
                <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-marca-crema border border-zinc-200 text-marca-gris text-xs font-corporativa font-bold uppercase tracking-wide w-fit">
                  Cliente Registrado
                </span>
              )}
            </section>
          )}

          {/* Formulario de Datos de Envío */}
          <section
            aria-labelledby="shipping-form-title"
            className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8"
          >
            <h2
              id="shipping-form-title"
              className="text-lg sm:text-xl font-corporativa font-black text-marca-negro mb-6 border-l-4 border-marca-primario pl-3"
            >
              {isAuthenticated ? 'Datos de Envío y Contacto' : '2. Datos de Envío y Contacto'}
            </h2>

            {orderError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm shadow-sm"
              >
                <p className="font-bold">{orderError}</p>
                {orderErrorDetails.length > 0 && (
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs">
                    {orderErrorDetails.map((detail, idx) => (
                      <li key={idx}>{detail}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <form id="checkout-shipping-form" onSubmit={handleConfirmOrder} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {isAuthenticated && savedAddresses.length > 0 && (
                <div className="sm:col-span-2 space-y-2.5 pb-2 border-b border-zinc-100">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-corporativa font-black uppercase tracking-wider text-marca-gris">
                      Elige una dirección guardada
                    </span>
                    <Link
                      to="/mi-cuenta"
                      className="inline-flex items-center min-h-[48px] px-2 text-xs font-corporativa font-bold text-marca-primario hover:underline"
                    >
                      Administrar libreta →
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => {
                      const active = Number(selectedAddressId) === Number(addr.id_direccion);
                      return (
                        <button
                          key={addr.id_direccion}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          aria-pressed={active}
                          className={`text-left p-4 rounded-2xl border-2 transition-all min-h-[48px] focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                            active
                              ? 'border-marca-primario bg-marca-primario/[0.06] shadow-sm'
                              : 'border-zinc-200 bg-marca-crema/30 hover:bg-white hover:border-marca-primario/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-marca-primario/10 text-marca-primario text-[11px] font-corporativa font-black uppercase">
                              {addr.etiqueta}
                              {addr.alias ? ` · ${addr.alias}` : ''}
                            </span>
                            {addr.es_principal && (
                              <span className="text-[10px] font-corporativa font-black uppercase text-emerald-700">
                                ★ Principal
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-marca-negro line-clamp-2">
                            {addr.direccion_formateada || addr.direccion_linea}
                          </p>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleSelectSavedAddress(null)}
                      aria-pressed={selectedAddressId === 'new'}
                      className={`text-left p-4 rounded-2xl border-2 border-dashed transition-all min-h-[48px] flex flex-col justify-center focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                        selectedAddressId === 'new'
                          ? 'border-marca-primario bg-marca-primario/[0.06]'
                          : 'border-zinc-300 bg-white hover:border-marca-primario/50'
                      }`}
                    >
                      <span className="text-xs font-corporativa font-black uppercase text-marca-primario">
                        + Enviar a otra dirección
                      </span>
                      <span className="text-[11px] text-marca-gris mt-0.5">
                        Ingresa una ubicación nueva para este pedido
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="chk-nombre" className="text-sm font-bold text-marca-negro">
                  Nombre completo del destinatario *
                </label>
                <input
                  id="chk-nombre"
                  name="nombre_destinatario"
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  value={shipping.nombre_destinatario}
                  onChange={handleShippingChange}
                  placeholder="Ej: Laura Camila Martínez"
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="chk-documento" className="text-sm font-bold text-marca-negro">
                  Documento de identidad *
                </label>
                <input
                  id="chk-documento"
                  name="documento_destinatario"
                  type="text"
                  required
                  minLength={5}
                  maxLength={20}
                  value={shipping.documento_destinatario}
                  onChange={handleShippingChange}
                  placeholder="Ej: 1020304050"
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="chk-telefono" className="text-sm font-bold text-marca-negro">
                  Teléfono / WhatsApp *
                </label>
                <input
                  id="chk-telefono"
                  name="telefono_contacto"
                  type="tel"
                  required
                  minLength={7}
                  maxLength={20}
                  value={shipping.telefono_contacto}
                  onChange={handleShippingChange}
                  placeholder="Ej: 3001234567"
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="chk-correo" className="text-sm font-bold text-marca-negro">
                  Correo electrónico *
                </label>
                <input
                  id="chk-correo"
                  name="correo_contacto"
                  type="email"
                  required
                  maxLength={150}
                  value={shipping.correo_contacto}
                  onChange={handleShippingChange}
                  placeholder="tu@correo.com"
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="chk-direccion" className="text-sm font-bold text-marca-negro">
                  Dirección completa y ciudad de entrega *
                </label>
                <input
                  id="chk-direccion"
                  name="direccion_envio"
                  type="text"
                  required
                  minLength={5}
                  maxLength={400}
                  value={shipping.direccion_envio}
                  onChange={handleShippingChange}
                  placeholder="Ej: Calle 80 # 15-40 Apto 302, Bogotá D.C."
                  className="w-full min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl border border-zinc-200 bg-marca-crema/40 hover:border-marca-gris/40 focus:bg-white text-sm sm:text-base text-marca-negro placeholder:text-marca-gris/60 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
              </div>

              {isAuthenticated && (savedAddresses.length === 0 || selectedAddressId === 'new') && (
                <div className="sm:col-span-2 bg-marca-crema/50 border border-zinc-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-3 min-h-[48px]">
                    <input
                      id="chk-save-address"
                      type="checkbox"
                      checked={saveNewAddressToBook}
                      onChange={(e) => setSaveNewAddressToBook(e.target.checked)}
                      className="h-5 w-5 accent-marca-primario rounded border-zinc-300 cursor-pointer"
                    />
                    <label
                      htmlFor="chk-save-address"
                      className="text-xs sm:text-sm font-bold text-marca-negro cursor-pointer select-none flex-1"
                    >
                      Guardar esta dirección en mi cuenta (Casa / Oficina) para próximas compras
                    </label>
                  </div>

                  {saveNewAddressToBook && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <select
                        aria-label="Etiqueta de dirección"
                        value={newAddressTag}
                        onChange={(e) => setNewAddressTag(e.target.value)}
                        className="min-h-[48px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm font-bold text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario"
                      >
                        <option value="Casa">Casa</option>
                        <option value="Oficina">Oficina</option>
                        <option value="Otro">Otro</option>
                      </select>
                      <input
                        type="text"
                        value={newAddressCity}
                        onChange={(e) => setNewAddressCity(e.target.value)}
                        placeholder="Ciudad (ej: Bogotá)"
                        className="min-h-[48px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario"
                      />
                      <input
                        type="text"
                        value={newAddressDept}
                        onChange={(e) => setNewAddressDept(e.target.value)}
                        placeholder="Departamento"
                        className="min-h-[48px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] min-w-[48px] bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none text-white font-corporativa font-black py-4 px-8 rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.55)] transition-all duration-200 active:scale-[0.98] uppercase tracking-wider text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
                >
                  {submitting
                    ? 'Procesando Pedido...'
                    : `Confirmar Pedido (${formatCurrency(summaryPricing.total)})`}
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Columna Derecha: Resumen del Pedido y Cupón Promocional */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <section
            aria-labelledby="order-summary-title"
            className="bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-8 space-y-6"
          >
            <h2
              id="order-summary-title"
              className="text-lg sm:text-xl font-corporativa font-black text-marca-negro border-l-4 border-marca-primario pl-3"
            >
              Resumen del Pedido ({items.length})
            </h2>

            <ul className="divide-y divide-zinc-100 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.id} className="py-3.5 flex items-center gap-3.5 first:pt-0 last:pb-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    width={56}
                    height={56}
                    loading="lazy"
                    className="w-14 h-14 rounded-xl object-cover bg-marca-crema border border-zinc-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-marca-negro truncate">{item.name}</p>
                    <p className="text-xs text-marca-gris font-medium">
                      {item.variant} · Cant. {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-corporativa font-black text-marca-negro shrink-0">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Bloque de Cupón Promocional (POST /api/cupones/validar) */}
            <div className="pt-5 border-t border-zinc-100 space-y-3">
              <label htmlFor="coupon-input" className="block text-sm font-bold text-marca-negro">
                ¿Tienes un cupón promocional? (Opcional)
              </label>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="coupon-input"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Ingresa tu código promocional"
                  className="w-full sm:flex-1 min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 focus:bg-white text-sm font-mono uppercase text-marca-negro placeholder:text-marca-gris/60 transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario focus:border-marca-primario"
                />
                {couponValidation?.valido ? (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="w-full sm:w-auto min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 font-corporativa font-bold text-xs uppercase tracking-wider hover:bg-red-100 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    Quitar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleValidateCoupon()}
                    disabled={couponLoading || !couponInput.trim()}
                    className="w-full sm:w-auto min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl bg-[#0A0B26] hover:bg-marca-primario disabled:opacity-40 disabled:cursor-not-allowed text-white font-corporativa font-bold text-xs uppercase tracking-wider transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
                  >
                    {couponLoading ? 'Validando...' : 'Aplicar'}
                  </button>
                )}
              </div>

              {couponError && (
                <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {couponError}
                </p>
              )}

              {couponValidation?.valido && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold leading-relaxed"
                >
                  {couponValidation.nota}
                </div>
              )}
            </div>

            {/* Totales */}
            <div className="pt-5 border-t border-zinc-100 space-y-3 text-sm">
              <div className="flex justify-between text-marca-gris">
                <span>Subtotal</span>
                <span className="font-bold text-marca-negro">
                  {formatCurrency(summaryPricing.subtotal)}
                </span>
              </div>

              {summaryPricing.discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50/70 border border-emerald-200/70 rounded-xl px-3 py-2">
                  <span>{summaryPricing.label}</span>
                  <span>-{formatCurrency(summaryPricing.discount)}</span>
                </div>
              )}

              <div className="flex justify-between text-marca-gris items-center">
                <span>Envío a todo Colombia</span>
                <span className="font-corporativa font-black text-emerald-700 uppercase text-xs bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Gratis
                </span>
              </div>

              <div className="flex justify-between items-baseline pt-4 border-t border-zinc-200">
                <span className="text-base font-corporativa font-black text-marca-negro">Total Estimado</span>
                <span className="text-2xl sm:text-3xl font-corporativa font-black text-marca-primario tracking-tight">
                  {formatCurrency(summaryPricing.total)}
                </span>
              </div>
              <p className="text-xs text-marca-gris leading-relaxed">
                Los descuentos no son acumulables. El servidor valida y calcula el valor definitivo al confirmar tu orden.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
