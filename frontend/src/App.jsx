import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import {
  Navbar,
  Footer,
  CartDrawer,
  WhatsAppButton,
} from './components';
import {
  Home,
  CategoryPage,
  ProductDetailPage,
  LegalPage,
  AdminProducts,
  NotFoundPage,
} from './pages';
import { CartProvider } from './context/CartContext';
import { ScrollToTop } from './utils';
import {
  NAV_LINKS,
  HERO_DATA,
  FOOTER_DATA,
} from './data/mockData';

/**
 * App Component
 * Orquestador principal SPA de GL Hazlo Tuyo con React Router v6 y CartContext global.
 * Sincroniza el enrutamiento declarativo, la persistencia reactiva del carrito y el desplazamiento superior/hash automático.
 */
export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        {/* Utilidad de auto-scroll al inicio o a elemento con hash en cada cambio de ruta */}
        <ScrollToTop />

        <div className="bg-marca-crema text-marca-negro font-corporativa antialiased selection:bg-marca-primario selection:text-white flex flex-col min-h-screen">
          {/* 1. Navbar Atómico conectado a CartContext */}
          <Navbar
            announcementText={HERO_DATA.announcementText}
            links={NAV_LINKS}
          />

          {/* 2. Contenido Principal con Rutas de la SPA */}
          <main id="main-content" className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/categoria/:categorySlug" element={<CategoryPage />} />
              <Route path="/categoria-:categorySlug" element={<CategoryPage />} />
              <Route path="/producto/:productSlug" element={<ProductDetailPage />} />
              <Route path="/producto-:productSlug" element={<ProductDetailPage />} />
              <Route path="/soporte-rastreo" element={<LegalPage title="Rastrea tu Pedido" />} />
              <Route path="/politica-garantia" element={<LegalPage title="Términos de Garantía" />} />
              <Route path="/politica-devoluciones" element={<LegalPage title="Políticas de Devolución" />} />
              <Route path="/politica-privacidad" element={<LegalPage title="Política de Privacidad" />} />
              <Route path="/admin" element={<AdminProducts />} />
              {/* Ruta 404 para cualquier URL no reconocida */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>

          {/* 3. Footer Atómico */}
          <Footer
            aboutText={FOOTER_DATA.aboutText}
            categories={FOOTER_DATA.categories}
            support={FOOTER_DATA.support}
            socialLinks={FOOTER_DATA.socialLinks}
            copyrightText={FOOTER_DATA.copyrightText}
            paymentMethodsText={FOOTER_DATA.paymentMethodsText}
            onNewsletterSubmit={(email) => {
              console.log('Newsletter subscripción:', email);
            }}
          />

          {/* 4. Drawer de Carrito Interactivo conectado a CartContext */}
          <CartDrawer />

          {/* 5. Botón Flotante WhatsApp */}
          <WhatsAppButton />
        </div>
      </BrowserRouter>
    </CartProvider>
  );
}
