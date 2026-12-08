import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import {
  Navbar,
  Footer,
  CartDrawer,
  WhatsAppButton,
  ProtectedRoute,
  SessionNoticeBanner,
} from './components';
import {
  Home,
  CategoryPage,
  ProductDetailPage,
  LegalPage,
  AdminProducts,
  NotFoundPage,
  LoginPage,
  RegisterPage,
  AccountPage,
  CheckoutPage,
} from './pages';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { newsletterService } from './services/newsletterService';
import { ScrollToTop } from './utils';
import {
  NAV_LINKS,
  HERO_DATA,
  FOOTER_DATA,
} from './data/mockData';

/**
 * App Component
 * Orquestador principal SPA de GL Hazlo Tuyo con React Router v6, AuthProvider y CartProvider globales.
 * Sincroniza el enrutamiento declarativo, la sesión JWT, el carrito y el newsletter real.
 */
export default function App() {
  const handleNewsletterSubmit = async (email) => {
    return newsletterService.subscribe(email);
  };

  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          {/* Utilidad de auto-scroll al inicio o a elemento con hash en cada cambio de ruta */}
          <ScrollToTop />

          <div className="bg-marca-crema text-marca-negro font-corporativa antialiased selection:bg-marca-primario selection:text-white flex flex-col min-h-screen">
            {/* 1. Navbar Atómico conectado a AuthContext y CartContext */}
            <Navbar
              announcementText={HERO_DATA.announcementText}
              links={NAV_LINKS}
            />

            {/* 1.1 Aviso global descartable ante sesión vencida o suspendida */}
            <SessionNoticeBanner />

            {/* 2. Contenido Principal con Rutas de la SPA */}
            <main id="main-content" className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/categoria/:categorySlug" element={<CategoryPage />} />
                <Route path="/categoria-:categorySlug" element={<CategoryPage />} />
                <Route path="/producto/:productSlug" element={<ProductDetailPage />} />
                <Route path="/producto-:productSlug" element={<ProductDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/registro" element={<RegisterPage />} />
                <Route
                  path="/mi-cuenta"
                  element={
                    <ProtectedRoute>
                      <AccountPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/soporte-rastreo" element={<LegalPage title="Rastrea tu Pedido" />} />
                <Route path="/politica-garantia" element={<LegalPage title="Términos de Garantía" />} />
                <Route path="/politica-devoluciones" element={<LegalPage title="Políticas de Devolución" />} />
                <Route path="/politica-privacidad" element={<LegalPage title="Política de Privacidad" />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'despachador']}>
                      <AdminProducts />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/despacho"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'despachador']}>
                      <AdminProducts />
                    </ProtectedRoute>
                  }
                />
                {/* Ruta 404 para cualquier URL no reconocida */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>

            {/* 3. Footer Atómico conectado a newsletterService */}
            <Footer
              aboutText={FOOTER_DATA.aboutText}
              categories={FOOTER_DATA.categories}
              support={FOOTER_DATA.support}
              socialLinks={FOOTER_DATA.socialLinks}
              copyrightText={FOOTER_DATA.copyrightText}
              paymentMethodsText={FOOTER_DATA.paymentMethodsText}
              onNewsletterSubmit={handleNewsletterSubmit}
            />

            {/* 4. Drawer de Carrito Interactivo conectado a CartContext */}
            <CartDrawer />

            {/* 5. Botón Flotante WhatsApp */}
            <WhatsAppButton />
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
