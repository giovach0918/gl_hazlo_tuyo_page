/**
 * Cliente HTTP base para el consumo de APIs en GL Hazlo Tuyo.
 * Construido sobre Fetch API con:
 * - Base `/api` (resuelta por el proxy de Vite hacia :3000)
 * - Inyección automática de `Authorization: Bearer <token>` desde localStorage
 * - Desempaquetado uniforme de `{ ok, message, data, errors }`
 * - Limpieza segura de sesión y notificación diferenciada ante respuestas 401 (sesión vencida)
 *   y 403 (cuenta suspendida), sin alterar jamás el carrito de compras.
 */

const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  '/api';

export const AUTH_TOKEN_STORAGE_KEY = 'gl_hazlo_tuyo_auth_token';
export const AUTH_FLASH_STORAGE_KEY = 'gl_hazlo_tuyo_auth_flash';

export const SESSION_EXPIRED_DEFAULT_MESSAGE =
  'Tu sesión expiró por seguridad. Inicia sesión nuevamente para continuar.';

const unauthorizedListeners = new Set();

/**
 * Guarda un aviso estructurado de cierre automático de sesión (`expired` | `suspended`).
 * @param {{ reason: 'expired' | 'suspended', message: string } | null} notice
 */
export function setAuthFlashNotice(notice) {
  if (typeof window === 'undefined') return;
  try {
    if (!notice || !notice.message) {
      window.sessionStorage.removeItem(AUTH_FLASH_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      AUTH_FLASH_STORAGE_KEY,
      JSON.stringify({
        reason: notice.reason || 'expired',
        message: String(notice.message),
      })
    );
  } catch {
    // Ignorar en entornos sin sessionStorage
  }
}

/**
 * Consume (lee y borra) el aviso estructurado `{ reason, message }` de sesión cerrada.
 * @returns {{ reason: 'expired' | 'suspended', message: string } | null}
 */
export function consumeAuthFlashNotice() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_FLASH_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(AUTH_FLASH_STORAGE_KEY);

    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.message) {
        return {
          reason: parsed.reason === 'suspended' ? 'suspended' : 'expired',
          message: String(parsed.message),
        };
      }
    } catch {
      return {
        reason: raw.toLowerCase().includes('suspendida') ? 'suspended' : 'expired',
        message: raw,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Alias compatible que devuelve solo el texto del aviso flash.
 * @returns {string|null}
 */
export function consumeAuthFlashMessage() {
  const notice = consumeAuthFlashNotice();
  return notice ? notice.message : null;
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
 * Elimina el token JWT de localStorage (sin tocar el carrito de compras).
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
 * Registra un listener que será invocado cuando el servidor responda 401/403 con sesión activa.
 * @param {(info: { status: number, reason: 'expired' | 'suspended', message: string, endpoint: string, suspended?: boolean }) => void} listener
 * @returns {() => void}
 */
export function registerUnauthorizedHandler(listener) {
  if (typeof listener !== 'function') return () => {};
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/**
 * Notifica limpieza segura de sesión ante un 401 (expirada) o 403 (cuenta suspendida).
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
      // Ignorar en entornos sin CustomEvent
    }
  }
}

/**
 * Clase para tipar errores personalizados de API.
 */
export class ApiError extends Error {
  constructor(message, status, errors = [], data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
    this.data = data;
  }
}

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
      payload !== null &&
      typeof payload === 'object' &&
      Object.prototype.hasOwnProperty.call(payload, 'ok');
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
        const reason = isSuspendedAccount403 ? 'suspended' : 'expired';
        const userFacingNotice = isSuspendedAccount403
          ? errorMessage
          : SESSION_EXPIRED_DEFAULT_MESSAGE;

        setAuthFlashNotice({
          reason,
          message: userFacingNotice,
        });

        notifyUnauthorizedSession({
          status: response.status,
          reason,
          message: userFacingNotice,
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
