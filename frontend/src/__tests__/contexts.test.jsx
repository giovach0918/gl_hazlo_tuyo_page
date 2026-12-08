import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CartProvider } from '../context/CartContext';
import { AuthProvider } from '../context/AuthContext';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { setAuthToken, getAuthToken } from '../services/apiClient';
import { authService } from '../services/authService';

function buildFakeJwt(payloadObj) {
  const encode = (obj) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payloadObj)}.sig`;
}

function CartConsumerHarness() {
  const { items, totalCount, subtotal, addItem, incrementQuantity, clearCart } = useCart();
  return (
    <div>
      <span data-testid="count">{totalCount}</span>
      <span data-testid="subtotal">{subtotal}</span>
      <span data-testid="first-id">{items[0]?.id || 'vacio'}</span>
      <button
        type="button"
        onClick={() =>
          addItem(
            {
              sku_producto: 'GL-FACIAL-AY1688',
              id: 'GL-FACIAL-AY1688',
              name: 'Masajeador Facial',
              price: 89900,
              variant: 'Oro Rosa',
            },
            2,
            false
          )
        }
      >
        Agregar
      </button>
      <button type="button" onClick={() => items[0] && incrementQuantity(items[0].id)}>
        Sumar
      </button>
      <button type="button" onClick={clearCart}>
        Vaciar
      </button>
    </div>
  );
}

function AuthConsumerHarness() {
  const { user, isAuthenticated, loading, sessionNotice } = useAuth();
  if (loading) return <p>Cargando...</p>;
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? 'autenticado' : 'invitado'}</span>
      <span data-testid="auth-role">{user?.rol || 'ninguno'}</span>
      <span data-testid="auth-notice">{sessionNotice?.reason || 'sin-aviso'}</span>
    </div>
  );
}

describe('Módulo Contextos Globales (CartContext y AuthContext)', () => {
  it('CartContext agrega variantes, incrementa cantidades, calcula subtotal y persiste en localStorage', () => {
    render(
      <CartProvider>
        <CartConsumerHarness />
      </CartProvider>
    );

    expect(screen.getByTestId('count')).toHaveTextContent('0');

    fireEvent.click(screen.getByText('Agregar'));
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('179800');

    fireEvent.click(screen.getByText('Sumar'));
    expect(screen.getByTestId('count')).toHaveTextContent('3');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('269700');

    const stored = JSON.parse(window.localStorage.getItem('gl_hazlo_tuyo_cart_state'));
    expect(stored[0].sku_producto).toBe('GL-FACIAL-AY1688');
    expect(stored[0].quantity).toBe(3);

    fireEvent.click(screen.getByText('Vaciar'));
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });

  it('AuthContext detecta proactivamente un JWT ya expirado al iniciar sin llamar al backend y conserva el carrito', async () => {
    const expiredJwt = buildFakeJwt({
      id_cliente: 11,
      rol: 'cliente',
      exp: Math.floor(Date.now() / 1000) - 120,
    });
    setAuthToken(expiredJwt);
    window.localStorage.setItem(
      'gl_hazlo_tuyo_cart_state',
      JSON.stringify([{ id: 'GL-TERMO-SPORT', quantity: 1 }])
    );

    const profileSpy = vi.spyOn(authService, 'getProfile');

    render(
      <AuthProvider>
        <AuthConsumerHarness />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('invitado');
    });

    expect(profileSpy).not.toHaveBeenCalled();
    expect(getAuthToken()).toBeNull();
    expect(screen.getByTestId('auth-notice')).toHaveTextContent('expired');
    expect(JSON.parse(window.localStorage.getItem('gl_hazlo_tuyo_cart_state'))).toHaveLength(1);
  });

  it('AuthContext hidrata sesión activa con rol real desde GET /api/auth/perfil', async () => {
    const activeJwt = buildFakeJwt({
      id_cliente: 15,
      rol: 'despachador',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    setAuthToken(activeJwt);

    vi.spyOn(authService, 'getProfile').mockResolvedValue({
      id_cliente: 15,
      nombres: 'Operador',
      apellidos: 'Logístico',
      correo: 'despachador@glhazlotuyo.com',
      rol: 'despachador',
      activo: true,
      descuento_bienvenida_usado: true,
    });

    render(
      <AuthProvider>
        <AuthConsumerHarness />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('autenticado');
    });
    expect(screen.getByTestId('auth-role')).toHaveTextContent('despachador');
    expect(screen.getByTestId('auth-notice')).toHaveTextContent('sin-aviso');
  });
});
