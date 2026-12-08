/**
 * Utilidades seguras de inspección de tokens JWT en el cliente (sin verificación de firma).
 * La validación criptográfica autoritativa siempre ocurre en el backend; en el frontend
 * se utiliza el claim `exp` únicamente para detectar sesiones vencidas proactivamente.
 */

/**
 * Decodifica una cadena Base64URL a texto UTF-8 de forma compatible con navegador y Node/jsdom.
 * @param {string} base64Url
 * @returns {string|null}
 */
function decodeBase64Url(base64Url) {
  if (typeof base64Url !== 'string' || base64Url.trim() === '') return null;
  const normalized = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);

  try {
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(padded, 'base64').toString('utf8');
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extrae el payload JSON de un JWT si tiene formato de 3 segmentos válido.
 * @param {string|null|undefined} token
 * @returns {Object|null}
 */
export function decodeJwtPayload(token) {
  if (typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const decodedText = decodeBase64Url(parts[1]);
  if (!decodedText) return null;

  try {
    const parsed = JSON.parse(decodedText);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Obtiene la marca de tiempo de expiración (`exp`) en milisegundos, o `null` si el token no la incluye.
 * @param {string|null|undefined} token
 * @returns {number|null}
 */
export function getJwtExpirationMs(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return null;
  }
  return payload.exp * 1000;
}

/**
 * Indica si un JWT ya venció con respecto al reloj actual (incluyendo un margen `skewMs` opcional).
 * Si el token no es un JWT con `exp` numérico, devuelve `false` para delegar la decisión al servidor.
 *
 * @param {string|null|undefined} token
 * @param {number} [skewMs=1000]
 * @returns {boolean}
 */
export function isJwtExpired(token, skewMs = 1000) {
  const expMs = getJwtExpirationMs(token);
  if (expMs === null) return false;
  return Date.now() >= expMs - Math.max(0, Number(skewMs) || 0);
}
