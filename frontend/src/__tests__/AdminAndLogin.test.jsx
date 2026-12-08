import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import AdminProducts from '../pages/AdminProducts';
import { SessionNoticeBanner } from '../components/common/SessionNoticeBanner';
import { setAuthFlashNotice, ApiError } from '../services/apiClient';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { couponService } from '../services/couponService';
import { clientService } from '../services/clientService';
import { newsletterService } from '../services/newsletterService';

const SAMPLE_ORDERS = [
  {
    id_pedido: 50,
    codigo_guia: 'GL-QA5050',
    fecha_orden: '2026-12-07T15:00:00Z',
    estado: 'Confirmado',
    id_cliente: 11,
    es_invitado: false,
    nombre_destinatario: 'Laura Martínez',
    documento_destinatario: '1020304050',
    telefono_contacto: '3001234567',
    correo_contacto: 'laura@ejemplo.com',
    direccion_envio: 'Calle 100 # 19-61, Bogotá',
    subtotal: 89900,
    descuento_aplicado: 8990,
    porcentaje_descuento: 10,
    tipo_descuento: 'primera_compra',
    total: 80910,
    detalles: [],
  },
];

describe('Módulos LoginPage, SessionNoticeBanner y Panel /admin por Rol', () => {
  it('LoginPage muestra aviso claro de Sesión Expirada y alerta de Bloqueo Temporal (429)', async () => {
    setAuthFlashNotice({
      reason: 'expired',
      message: 'Tu sesión expiró por seguridad. Inicia sesión nuevamente para continuar.',
    });

    const loginMock = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError(
          'Demasiados intentos fallidos (5/5). Tu cuenta ha sido bloqueada temporalmente por 15 minutos.',
          429
        )
      );

    render(
      <AuthContext.Provider
        value={{
          user: null,
          isAuthenticated: false,
          loading: false,
          sessionNotice: null,
          dismissSessionNotice: vi.fn(),
          login: loginMock,
        }}
      >
        <MemoryRouter
          initialEntries={['/login']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    // 1. Muestra aviso flash de sesión expirada al llegar a /login
    expect(screen.getByText('Sesión Expirada')).toBeInTheDocument();
    expect(screen.getByText(/Tu sesión expiró por seguridad/i)).toBeInTheDocument();

    // 2. Al recibir HTTP 429 muestra Protección Temporal de Seguridad
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'cliente@gl.com' },
    });
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'ClaveErronea' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar a mi Cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText('Protección Temporal de Seguridad')).toBeInTheDocument();
    });
    expect(screen.getByText(/bloqueada temporalmente por 15 minutos/i)).toBeInTheDocument();
  });

  it('SessionNoticeBanner informa que el carrito permanece guardado y permite descartar el aviso', () => {
    const dismissMock = vi.fn();
    render(
      <AuthContext.Provider
        value={{
          sessionNotice: {
            reason: 'expired',
            message: 'Tu sesión expiró por seguridad.',
          },
          dismissSessionNotice: dismissMock,
        }}
      >
        <MemoryRouter
          initialEntries={['/checkout']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <SessionNoticeBanner />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText(/Tu carrito de compras permanece guardado/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cerrar aviso de sesión/i }));
    expect(dismissMock).toHaveBeenCalledTimes(1);
  });

  it('AdminProducts renderiza vista exclusiva de logística para "despachador" sin pestañas de catálogo/usuarios ni opción Cancelado', async () => {
    const ordersSpy = vi.spyOn(orderService, 'getAllOrders').mockResolvedValue(SAMPLE_ORDERS);
    const clientsSpy = vi.spyOn(clientService, 'getAllClients');

    render(
      <AuthContext.Provider
        value={{
          user: {
            id_cliente: 15,
            nombres: 'Operador',
            apellidos: 'Logístico',
            correo: 'despachador@glhazlotuyo.com',
            rol: 'despachador',
          },
          isAuthenticated: true,
          loading: false,
        }}
      >
        <MemoryRouter
          initialEntries={['/admin']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <AdminProducts />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('GL-QA5050')).toBeInTheDocument();
    });

    expect(ordersSpy).toHaveBeenCalledTimes(1);
    expect(clientsSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/Centro Logístico de Despachos/i)).toBeInTheDocument();
    expect(screen.queryByText(/2\. Catálogo y Cupones/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/3\. Clientes, Roles y Seguridad/i)).not.toBeInTheDocument();

    // El selector de estado de la orden NO ofrece "Cancelado" al despachador
    const statusSelect = screen.getByLabelText(/Cambiar estado de guía GL-QA5050/i);
    const optionValues = Array.from(statusSelect.querySelectorAll('option')).map((o) => o.value);
    expect(optionValues).toContain('En Preparación');
    expect(optionValues).toContain('Enviado');
    expect(optionValues).not.toContain('Cancelado');
  });

  it('AdminProducts renderiza las 3 pestañas completas para "admin" y exige confirmación UI accesible (sin window.confirm) al cancelar una guía', async () => {
    vi.spyOn(orderService, 'getAllOrders').mockResolvedValue(SAMPLE_ORDERS);
    vi.spyOn(productService, 'getProducts').mockResolvedValue([
      {
        sku_producto: 'GL-FACIAL-AY1688',
        name: 'Masajeador Facial',
        price: 89900,
        stock: 4,
        category: 'Masajeadores',
        id_categoria: 1,
      },
    ]);
    vi.spyOn(categoryService, 'getCategories').mockResolvedValue([
      { id_categoria: 1, name: 'Masajeadores', slug: 'masajeadores', total_productos: 3 },
    ]);
    vi.spyOn(couponService, 'getAllCoupons').mockResolvedValue([]);
    vi.spyOn(clientService, 'getAllClients').mockResolvedValue([
      { id_cliente: 1, nombres: 'Admin', apellidos: 'GL', correo: 'admin@gl.com', documento: '100', rol: 'admin', activo: true },
    ]);
    vi.spyOn(newsletterService, 'getAllSubscribers').mockResolvedValue([]);
    const updateStatusSpy = vi
      .spyOn(orderService, 'updateOrderStatus')
      .mockResolvedValue({ ...SAMPLE_ORDERS[0], estado: 'Cancelado' });

    render(
      <AuthContext.Provider
        value={{
          user: {
            id_cliente: 1,
            nombres: 'Laura',
            apellidos: 'Admin',
            correo: 'admin@glhazlotuyo.com',
            rol: 'admin',
          },
          isAuthenticated: true,
          loading: false,
        }}
      >
        <MemoryRouter
          initialEntries={['/admin']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <AdminProducts />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('GL-QA5050')).toBeInTheDocument();
    });

    expect(screen.getByText(/1\. Pedidos y Logística/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Catálogo y Cupones/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Clientes, Roles y Seguridad/i)).toBeInTheDocument();

    // Seleccionar "Cancelado" abre alertdialog accesible en lugar de window.confirm
    const statusSelect = screen.getByLabelText(/Cambiar estado de guía GL-QA5050/i);
    fireEvent.change(statusSelect, { target: { value: 'Cancelado' } });

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(updateStatusSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Sí, Cancelar Guía/i }));
    await waitFor(() => {
      expect(updateStatusSpy).toHaveBeenCalledWith(50, 'Cancelado');
    });
  });
});
