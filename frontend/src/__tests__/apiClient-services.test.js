import { describe, it, expect, vi } from 'vitest';
import {
  apiClient,
  ApiError,
  setAuthToken,
  getAuthToken,
  consumeAuthFlashNotice,
  registerUnauthorizedHandler,
} from '../services/apiClient';
import { mapProductFromApi } from '../services/productService';
import { mapCategoryFromApi } from '../services/categoryService';

describe('Módulo apiClient y Adaptadores de Servicios Frontend', () => {
  it('apiClient inyecta Authorization: Bearer y desempaqueta respuestas { ok: true, data }', async () => {
    setAuthToken('jwt_activo_123');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ok: true,
        message: 'Perfil cargado',
        data: { id_cliente: 11, nombres: 'Giovanni' },
      }),
    });

    const data = await apiClient('/auth/perfil');
    expect(data).toEqual({ id_cliente: 11, nombres: 'Giovanni' });

    const [, fetchConfig] = fetchSpy.mock.calls[0];
    expect(fetchConfig.headers.Authorization).toBe('Bearer jwt_activo_123');
  });

  it('apiClient limpia token, preserva carrito y notifica reason="expired" ante un HTTP 401 de sesión vencida', async () => {
    setAuthToken('jwt_vencido_456');
    window.localStorage.setItem(
      'gl_hazlo_tuyo_cart_state',
      JSON.stringify([{ id: 'GL-FACIAL-AY1688', quantity: 2 }])
    );

    const events = [];
    const unsubscribe = registerUnauthorizedHandler((info) => events.push(info));

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: { get: () => 'application/json' },
      json: async () => ({
        ok: false,
        message: 'Tu sesión ha expirado. Inicia sesión nuevamente.',
      }),
    });

    await expect(apiClient('/pedidos/mis-pedidos')).rejects.toThrow(ApiError);

    expect(getAuthToken()).toBeNull();
    expect(events).toHaveLength(1);
    expect(events[0].reason).toBe('expired');

    const flash = consumeAuthFlashNotice();
    expect(flash?.reason).toBe('expired');
    expect(flash?.message).toMatch(/expiró/i);

    // El carrito en localStorage permanece 100 % intacto
    expect(JSON.parse(window.localStorage.getItem('gl_hazlo_tuyo_cart_state'))).toHaveLength(1);

    unsubscribe();
  });

  it('apiClient distingue HTTP 403 por cuenta suspendida y NO cierra sesión en validación de contraseña actual', async () => {
    setAuthToken('jwt_activo_789');

    // 1. Error 401 por contraseña actual incorrecta en /clientes/password -> NO debe cerrar la sesión
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: { get: () => 'application/json' },
      json: async () => ({
        ok: false,
        message: 'La contraseña actual es incorrecta.',
      }),
    });

    await expect(
      apiClient('/clientes/password', { method: 'PUT', body: { password_actual: 'x' } })
    ).rejects.toThrow(ApiError);
    expect(getAuthToken()).toBe('jwt_activo_789');

    // 2. Error 403 por cuenta suspendida -> revoca sesión y registra reason="suspended"
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      headers: { get: () => 'application/json' },
      json: async () => ({
        ok: false,
        message: 'Tu cuenta se encuentra suspendida: Revisión administrativa',
      }),
    });

    await expect(apiClient('/auth/perfil')).rejects.toThrow(ApiError);
    expect(getAuthToken()).toBeNull();
    expect(consumeAuthFlashNotice()).toEqual({
      reason: 'suspended',
      message: 'Tu cuenta se encuentra suspendida: Revisión administrativa',
    });
  });

  it('mapProductFromApi y mapCategoryFromApi normalizan correctamente columnas MySQL en español', () => {
    const prod = mapProductFromApi({
      sku_producto: 'gl-facial-ay1688',
      nombre_producto: 'Masajeador Facial',
      slug: 'AY1688',
      precio: '89900',
      precio_anterior: '120000',
      stock: '25',
      id_categoria: '1',
      categoria_nombre: 'Masajeadores',
      categoria_slug: 'masajeadores',
      destacado: 1,
      variantes: '["Blanco Perla","Oro Rosa"]',
    });

    expect(prod.sku_producto).toBe('GL-FACIAL-AY1688');
    expect(prod.slug).toBe('ay1688');
    expect(prod.price).toBe(89900);
    expect(prod.originalPrice).toBe(120000);
    expect(prod.stock).toBe(25);
    expect(prod.isFeatured).toBe(true);
    expect(prod.variants).toEqual(['Blanco Perla', 'Oro Rosa']);

    const cat = mapCategoryFromApi({
      id_categoria: 2,
      nombre_categoria: 'Termos Inteligentes',
      slug: 'termos',
      total_productos: 3,
    });
    expect(cat.id_categoria).toBe(2);
    expect(cat.name).toBe('Termos Inteligentes');
    expect(cat.href).toBe('/categoria/termos');
    expect(cat.total_productos).toBe(3);
  });
});
