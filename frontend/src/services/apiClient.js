/**
 * Cliente HTTP base para el consumo de APIs en GL Hazlo Tuyo.
 * Construido sobre Fetch API con:
 * - Base `/api` (resuelta por el proxy de Vite hacia :3000)
 * - Inyección automática de `Authorization: Bearer <token>` desde localStorage
 * - Desempaquetado uniforme de `{ ok, message, data, errors }`
 * - Limpieza segura de sesión ante respuestas 401 con sesión activa
 */

const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  '/api';

export const AUTH_TOKEN_STORAGE_KEY = 'gl_hazlo_tuyo_auth_token';
export const AUTH_FLASH_STORAGE_KEY = 'gl_hazlo_tuyo_auth_flash';

const unauthorizedListeners = new Set();

/**
 * Consume (lee y borra) un aviso temporal de sesión revocada o suspendida.
 * @returns {string|null}
 */
export function consumeAuthFlashMessage() {
  if (typeof window === 'undefined') return null;
  try {
    const msg = window.sessionStorage.getItem(AUTH_FLASH_STORAGE_KEY);
    if (msg) {
      window.sessionStorage.removeItem(AUTH_FLASH_STORAGE_KEY);
    }
    return msg || null;
  } catch {
    return null;
  }
}

/**
 * Obtiene el token JWT almacenado en localStorage de forma segura.
 * @returns {string|null}
 */
export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Guarda el token JWT en localStorage.
 * @param {string} token
 */
export function setAuthToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch (err) {
    console.error('[apiClient] Error al guardar token en localStorage:', err);
  }
}

/**
 * Elimina el token JWT de localStorage.
 */
export function clearAuthToken() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch (err) {
    console.error('[apiClient] Error al limpiar token en localStorage:', err);
  }
}

/**
 * Registra un listener que será invocado cuando el servidor responda 401 con una sesión activa.
 * @param {(info: { status: number, message: string, endpoint: string }) => void} listener
 * @returns {() => void} Función para desuscribir el listener
 */
export function registerUnauthorizedHandler(listener) {
  if (typeof listener !== 'function') return () => {};
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/**
 * Notifica limpieza segura de sesión ante un 401 autenticado.
 * @param {{ status: number, message: string, endpoint: string }} info
 */
function notifyUnauthorizedSession(info) {
  clearAuthToken();

  unauthorizedListeners.forEach((listener) => {
    try {
      listener(info);
    } catch (err) {
      console.error('[apiClient] Error ejecutando listener de sesión expirada:', err);
    }
  });

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('gl:auth-unauthorized', { detail: info }));
    } catch {
      // Ignorar en entornos sin soporte de CustomEvent
    }
  }
}

/**
 * Clase para tipar errores personalizados de API.
 */
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {Array<string>} [errors=[]]
   * @param {any} [data=null]
   */
  constructor(message, status, errors = [], data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
    this.data = data;
  }
}

/**
 * Determina si una respuesta 401 corresponde a una sesión inválida/expirada
 * (excluyendo validación de contraseña actual en /clientes/password).
 * @param {string} endpoint
 * @param {string} message
 * @returns {boolean}
 */
function isPasswordValidation401(endpoint, message) {
  const normalizedEndpoint = String(endpoint || '').toLowerCase();
  const normalizedMessage = String(message || '').toLowerCase();
  return (
    normalizedEndpoint.includes('/clientes/password') &&
    normalizedMessage.includes('contraseña actual')
  );
}

/**
 * Petición centralizada con Fetch.
 *
 * @param {string} endpoint - Ruta relativa (ej: '/productos')
 * @param {RequestInit & {
 *   skipAuth?: boolean,
 *   skipAuthCleanup?: boolean,
 *   rawEnvelope?: boolean
 * }} [options={}] - Opciones de fetch y control de autenticación/desempaquetado
 * @returns {Promise<any>}
 */
export async function apiClient(endpoint, options = {}) {
  const {
    skipAuth = false,
    skipAuthCleanup = false,
    rawEnvelope = false,
    headers: customHeaders = {},
    ...fetchOptions
  } = options;

  const url = `${API_BASE_URL.replace(/\/$/, '')}/${String(endpoint).replace(/^\//, '')}`;

  const token = skipAuth ? null : getAuthToken();
  const hasActiveSession = Boolean(token);

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  const isFormData =
    typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;

  if (!isFormData && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const config = {
    ...fetchOptions,
    headers,
  };

  if (config.body && typeof config.body === 'object' && !isFormData) {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);

    if (response.status === 204) {
      return null;
    }

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
    } else {
      try {
        const text = await response.text();
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = null;
      }
    }

    const isEnvelope =
      payload !== null && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'ok');
    const envelopeFailed = isEnvelope && payload.ok === false;

    if (!response.ok || envelopeFailed) {
      const errorMessage =
        (payload && (payload.message || payload.error)) ||
        `Error HTTP ${response.status}: ${response.statusText}`;
      const errorList = payload && Array.isArray(payload.errors) ? payload.errors : [];

      const isSuspendedAccount403 =
        response.status === 403 &&
        String(errorMessage || '').toLowerCase().includes('suspendida');

      if (
        (response.status === 401 || isSuspendedAccount403) &&
        hasActiveSession &&
        !skipAuthCleanup &&
        !isPasswordValidation401(endpoint, errorMessage)
      ) {
        if (isSuspendedAccount403 && typeof window !== 'undefined') {
          try {
            window.sessionStorage.setItem(AUTH_FLASH_STORAGE_KEY, errorMessage);
          } catch {
            // Ignorar si sessionStorage no está disponible
          }
        }
        notifyUnauthorizedSession({
          status: response.status,
          message: errorMessage,
          endpoint,
          suspended: isSuspendedAccount403,
        });
      }

      throw new ApiError(errorMessage, response.status, errorList, payload);
    }

    if (isEnvelope) {
      return rawEnvelope ? payload : payload.data;
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(err.message || 'Error de conexión con el servidor', 0, []);
  }
}

export default apiClient;
