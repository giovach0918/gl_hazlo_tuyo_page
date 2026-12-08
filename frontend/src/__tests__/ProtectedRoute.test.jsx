import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ProtectedRoute } from '../components/common/ProtectedRoute';

function LoginCaptureStub() {
  const location = useLocation();
  return <div data-testid="login-redirect">Redirigido desde: {location.state?.from}</div>;
}

function renderWithAuth(authValue, initialPath = '/admin') {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter
        initialEntries={[initialPath]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/login" element={<LoginCaptureStub />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin', 'despachador']}>
                <div>Vista Operativa Autorizada</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Módulo ProtectedRoute (Guardas de Rutas Privadas y RBAC)', () => {
  it('muestra indicador accesible mientras loading=true sin redirigir prematuramente', () => {
    renderWithAuth({ loading: true, isAuthenticated: false, user: null });
    expect(screen.getByText(/Verificando tu sesión segura/i)).toBeInTheDocument();
  });

  it('redirige visitantes no autenticados a /login preservando state.from', () => {
    renderWithAuth({ loading: false, isAuthenticated: false, user: null }, '/admin?tab=pedidos');
    expect(screen.getByTestId('login-redirect')).toHaveTextContent(
      'Redirigido desde: /admin?tab=pedidos'
    );
  });

  it('bloquea con vista 403 a un usuario con rol "cliente" que intenta ingresar a /admin', () => {
    renderWithAuth({
      loading: false,
      isAuthenticated: true,
      user: { id_cliente: 11, nombres: 'Cliente', rol: 'cliente' },
    });
    expect(screen.getByText(/Acceso Restringido · Código 403/i)).toBeInTheDocument();
    expect(screen.queryByText('Vista Operativa Autorizada')).not.toBeInTheDocument();
  });

  it('permite acceso tanto a rol "admin" como a rol "despachador"', () => {
    const { unmount } = renderWithAuth({
      loading: false,
      isAuthenticated: true,
      user: { id_cliente: 15, nombres: 'Operador', rol: 'despachador' },
    });
    expect(screen.getByText('Vista Operativa Autorizada')).toBeInTheDocument();
    unmount();

    renderWithAuth({
      loading: false,
      isAuthenticated: true,
      user: { id_cliente: 1, nombres: 'Admin', rol: 'admin' },
    });
    expect(screen.getByText('Vista Operativa Autorizada')).toBeInTheDocument();
  });
});
