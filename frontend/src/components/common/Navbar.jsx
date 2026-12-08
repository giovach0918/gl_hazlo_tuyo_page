import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';

/**
 * Navbar Component
 * Encabezado de navegación responsive con barra de anuncios, acceso a Auth/Mi Cuenta,
 * badge condicional "10% OFF 1.ª compra", menú móvil y disparador de carrito.
 *
 * @param {Object} [props]
 * @param {string} [props.announcementText] Texto de la barra superior de anuncios.
 * @param {string} [props.logoSrc] Ruta de la imagen del logotipo.
 * @param {Array<{ id: string, label: string, href: string }>} [props.links] Enlaces principales de navegación.
 * @param {number} [props.cartCount] Cantidad de productos en el carrito.
 * @param {() => void} [props.onOpenCart] Manejador para abrir el drawer.
 */
export const Navbar = ({
  announcementText = '🇨🇴 Envío gratis a todo Colombia - Pago Contra Entrega 🇨🇴',
  logoSrc = 'https://placehold.co/180x50?text=GL+Hazlo+Tuyo',
  links = [],
  cartCount: propCartCount,
  onOpenCart: propOnOpenCart,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Conectar defensivamente con CartContext
  let cart = null;
  try {
    cart = useCart();
  } catch {
    // Si se utiliza aislado sin Provider
  }

  // Conectar defensivamente con AuthContext
  let auth = null;
  try {
    auth = useAuth();
  } catch {
    // Si se utiliza aislado sin Provider
  }

  const cartCount = propCartCount !== undefined ? propCartCount : cart?.totalCount ?? 0;
  const onOpenCart = propOnOpenCart || cart?.openCart || (() => {});
  const isAuthenticated = Boolean(auth?.isAuthenticated);
  const user = auth?.user || null;
  const showWelcomeBadge = isAuthenticated && user?.descuento_bienvenida_usado === false;
  const isOperator = isAuthenticated && (user?.rol === 'admin' || user?.rol === 'despachador');
  const operatorLabel = user?.rol === 'admin' ? 'Panel Admin' : 'Despachos';

  const handleLogout = () => {
    auth?.logout?.();
    setIsMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      {/* Barra de Anuncios Superior */}
      {announcementText && (
        <div className="bg-gradient-to-r from-[#0A0B26] via-marca-primario to-[#0A0B26] text-white text-[11px] sm:text-xs md:text-sm font-bold py-1.5 px-3 sm:px-4 text-center tracking-wide min-h-[44px] flex items-center justify-center flex-wrap gap-x-3 gap-y-1 overflow-x-clip">
          <p className="leading-snug">{announcementText}</p>
          {showWelcomeBadge && (
            <Link
              to="/checkout"
              className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] -my-2 px-1 rounded-full focus:outline-none focus:ring-2 focus:ring-white group shrink-0"
            >
              <span className="inline-flex items-center bg-emerald-300 text-[#0A0B26] group-hover:bg-white group-hover:text-marca-primario text-[10px] sm:text-[11px] font-corporativa font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm transition-colors whitespace-nowrap leading-none">
                10% OFF 1.ª compra
              </span>
            </Link>
          )}
        </div>
      )}

      {/* Encabezado Principal Sticky */}
      <header className="sticky top-0 z-40 bg-marca-crema/95 backdrop-blur-md border-b border-marca-gris/20 shadow-sm overflow-x-clip">
        <nav
          aria-label="Navegación principal"
          className="container mx-auto px-3 sm:px-4 min-h-[64px] py-1.5 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Botón Hamburger Móvil */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 -ml-1 text-marca-gris hover:text-marca-negro hover:bg-marca-negro/5 focus:outline-none focus:ring-2 focus:ring-marca-primario rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center transition-colors"
            >
              <svg
                aria-hidden="true"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* Logotipo enlazado con <Link to="/"> */}
            <Link
              to="/"
              aria-label="Ir al inicio"
              className="focus:outline-none focus:ring-2 focus:ring-marca-primario rounded-xl min-h-[48px] min-w-[48px] flex items-center shrink-0"
            >
              <img
                src={logoSrc}
                alt="GL Hazlo Tuyo Logo"
                width={180}
                height={50}
                className="h-7 sm:h-8 w-auto max-w-[135px] sm:max-w-[155px] xl:max-w-[180px] object-contain"
              />
            </Link>
          </div>

          {/* Menú Desktop con <NavLink> */}
          <ul className="hidden lg:flex items-center gap-1 xl:gap-4 shrink-0">
            {links.map((link) => (
              <li key={link.id || link.label}>
                <NavLink
                  to={link.href}
                  end={link.href === '/'}
                  className={({ isActive }) =>
                    `text-xs xl:text-sm transition-colors py-2 px-2.5 xl:px-3 focus:outline-none focus:ring-2 focus:ring-marca-primario rounded-t-lg min-h-[48px] min-w-[48px] flex items-center justify-center whitespace-nowrap ${
                      isActive
                        ? 'text-marca-primario border-b-2 border-marca-primario font-black bg-marca-primario/5'
                        : 'text-marca-gris hover:text-marca-primario hover:bg-marca-primario/5 font-bold'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Acciones de Usuario (Auth / Mi Cuenta) + Carrito */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-1.5 xl:gap-2">
                {showWelcomeBadge && (
                  <span className="inline-flex items-center bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] xl:text-[11px] font-corporativa font-black uppercase tracking-tight px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap leading-none shrink-0">
                    10% OFF 1.ª compra
                  </span>
                )}
                {isOperator && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      `text-xs font-corporativa font-black px-3 py-2 rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario whitespace-nowrap ${
                        isActive
                          ? 'bg-[#0A0B26] text-white shadow-sm'
                          : 'bg-[#0A0B26]/10 text-[#0A0B26] hover:bg-[#0A0B26] hover:text-white'
                      }`
                    }
                  >
                    {operatorLabel}
                  </NavLink>
                )}
                <NavLink
                  to="/mi-cuenta"
                  className={({ isActive }) =>
                    `text-xs xl:text-sm font-bold px-2.5 xl:px-3 py-2 rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario whitespace-nowrap max-w-[150px] xl:max-w-[195px] truncate ${
                      isActive
                        ? 'text-marca-primario bg-marca-primario/10 font-black'
                        : 'text-marca-negro hover:text-marca-primario hover:bg-marca-primario/5'
                    }`
                  }
                >
                  {user?.nombres ? `Mi Cuenta (${user.nombres.split(' ')[0]})` : 'Mi Cuenta'}
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-bold text-marca-gris hover:text-red-700 hover:bg-red-50 px-2.5 xl:px-3 py-2 rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 whitespace-nowrap"
                >
                  Cerrar Sesión
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-3.5 xl:px-4 py-2 text-xs xl:text-sm font-corporativa font-bold text-marca-primario bg-marca-primario/10 hover:bg-marca-primario hover:text-white rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario whitespace-nowrap"
              >
                Iniciar Sesión
              </Link>
            )}

            {/* Botón del Carrito */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Ver carrito de compras"
              className="relative p-2 text-marca-gris hover:text-marca-negro hover:bg-marca-negro/5 focus:outline-none focus:ring-2 focus:ring-marca-primario rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center transition-colors shrink-0"
            >
              <svg
                aria-hidden="true"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="absolute top-1 right-1 bg-marca-primario text-white text-[10px] font-black h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center shadow-sm">
                {cartCount}
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Menú Lateral Móvil con Backdrop */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop con desenfoque */}
          <div
            className="fixed inset-0 bg-marca-negro/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Lateral */}
          <aside
            aria-label="Menú de navegación móvil"
            className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-marca-crema shadow-2xl p-6 h-full border-r border-marca-gris/20 z-10 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              {/* Botón Cerrar */}
              <div className="flex items-center justify-between pb-4 border-b border-marca-gris/15">
                <span className="font-corporativa font-black text-marca-negro text-lg tracking-tight">
                  Menú GL
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="p-2 text-marca-gris hover:text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario rounded-xl min-h-[48px] min-w-[48px] flex items-center justify-center bg-white border border-marca-gris/15 hover:bg-marca-negro/5 transition-colors shadow-sm"
                >
                  <svg
                    aria-hidden="true"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-5 h-5"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Lista de Enlaces Móviles con <NavLink> y cierre automático */}
              <nav className="mt-6">
                <ul className="flex flex-col gap-2">
                  {links.map((link) => (
                    <li key={link.id || link.label}>
                      <NavLink
                        to={link.href}
                        end={link.href === '/'}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `py-3 px-4 text-base rounded-xl focus:outline-none focus:ring-2 focus:ring-marca-primario transition-colors min-h-[48px] min-w-[48px] flex items-center ${
                            isActive
                              ? 'text-marca-primario bg-marca-primario/10 border-l-4 border-marca-primario font-black'
                              : 'text-marca-negro font-bold hover:bg-marca-primario/10 hover:text-marca-primario'
                          }`
                        }
                      >
                        {link.label}
                      </NavLink>
                    </li>
                  ))}
                  <li className="my-2 border-t border-marca-gris/10" role="separator" />
                  <li>
                    <Link
                      to="/#catalogo"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="py-3 px-4 text-sm font-semibold text-marca-gris hover:text-marca-negro hover:bg-marca-negro/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-marca-primario transition-colors min-h-[48px] min-w-[48px] flex items-center"
                    >
                      Productos Destacados
                    </Link>
                  </li>
                  <li className="my-2 border-t border-marca-gris/10" role="separator" />
                  {isAuthenticated ? (
                    <>
                      {showWelcomeBadge && (
                        <li className="px-2 py-1">
                          <span className="inline-flex items-center bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-corporativa font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                            10% OFF 1.ª compra
                          </span>
                        </li>
                      )}
                      {isOperator && (
                        <li>
                          <NavLink
                            to="/admin"
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={({ isActive }) =>
                              `py-3 px-4 text-base rounded-xl min-h-[48px] min-w-[48px] flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                                isActive
                                  ? 'bg-[#0A0B26] text-white font-corporativa font-black'
                                  : 'bg-[#0A0B26]/10 text-[#0A0B26] font-corporativa font-black hover:bg-[#0A0B26] hover:text-white'
                              }`
                            }
                          >
                            {operatorLabel}
                          </NavLink>
                        </li>
                      )}
                      <li>
                        <NavLink
                          to="/mi-cuenta"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            `py-3 px-4 text-base rounded-xl min-h-[48px] min-w-[48px] flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                              isActive
                                ? 'text-marca-primario bg-marca-primario/10 font-black'
                                : 'text-marca-negro font-bold hover:bg-marca-primario/10 hover:text-marca-primario'
                            }`
                          }
                        >
                          Mi Cuenta
                        </NavLink>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full text-left py-3 px-4 text-base font-bold text-red-700 hover:bg-red-50 rounded-xl min-h-[48px] min-w-[48px] flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          Cerrar Sesión
                        </button>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <NavLink
                          to="/login"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="py-3 px-4 text-base font-corporativa font-black text-marca-primario bg-marca-primario/10 hover:bg-marca-primario hover:text-white rounded-xl min-h-[48px] min-w-[48px] flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
                        >
                          Iniciar Sesión
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/registro"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="py-3 px-4 text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl min-h-[48px] min-w-[48px] flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          Crear Cuenta (10 % OFF)
                        </NavLink>
                      </li>
                    </>
                  )}
                </ul>
              </nav>
            </div>

            <div className="text-xs text-marca-gris/70 text-center pt-4 border-t border-marca-gris/10">
              GL Hazlo Tuyo &copy; 2026
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default Navbar;
