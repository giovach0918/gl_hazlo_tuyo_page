const env = require('../config/env');
const { AppError } = require('./error.middleware');

const stores = new Set();

/**
 * Limpia todos los contadores en memoria (útil para aislamiento en suites de pruebas).
 */
function resetAllRateLimiters() {
  for (const store of stores) {
    store.clear();
  }
}

/**
 * Extrae la IP del cliente de forma segura.
 * @param {import('express').Request} req
 * @returns {string}
 */
function resolveClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim() !== '') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Crea un middleware de limitación de peticiones (sliding window en memoria por IP).
 *
 * @param {{
 *   windowMs?: number,
 *   maxRequests?: number,
 *   keyPrefix?: string,
 *   skipSuccessfulRequests?: boolean,
 *   message?: string
 * }} [options]
 */
function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 10,
  keyPrefix = 'rl',
  skipSuccessfulRequests = false,
  message = 'Demasiados intentos desde esta conexión. Por favor espera unos minutos antes de volver a intentarlo.',
} = {}) {
  const hitsByKey = new Map();
  stores.add(hitsByKey);

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hitsByKey.entries()) {
      const valid = timestamps.filter((ts) => now - ts < windowMs);
      if (valid.length === 0) {
        hitsByKey.delete(key);
      } else {
        hitsByKey.set(key, valid);
      }
    }
  }, Math.min(windowMs, 60 * 1000));

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return function rateLimiterMiddleware(req, res, next) {
    const now = Date.now();
    const ip = resolveClientIp(req);
    const key = `${keyPrefix}:${ip}`;

    const recentHits = (hitsByKey.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recentHits.length >= maxRequests) {
      const oldestHit = recentHits[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestHit + windowMs - now) / 1000));

      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');

      return next(new AppError(message, 429));
    }

    recentHits.push(now);
    hitsByKey.set(key, recentHits);

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - recentHits.length)));

    if (skipSuccessfulRequests) {
      res.on('finish', () => {
        if (res.statusCode < 400) {
          const current = hitsByKey.get(key);
          if (Array.isArray(current)) {
            const idx = current.indexOf(now);
            if (idx !== -1) {
              current.splice(idx, 1);
            }
            if (current.length === 0) {
              hitsByKey.delete(key);
            }
          }
        }
      });
    }

    return next();
  };
}

const loginRateLimiter = createRateLimiter({
  windowMs: env.security.authRateLimitWindowMs,
  maxRequests: env.security.authRateLimitMax,
  keyPrefix: 'auth-login',
  skipSuccessfulRequests: true,
  message:
    'Se detectaron demasiados intentos fallidos de inicio de sesión desde tu dirección IP. Intenta nuevamente en unos minutos.',
});

const registerRateLimiter = createRateLimiter({
  windowMs: env.security.authRateLimitWindowMs,
  maxRequests: env.security.authRateLimitMax,
  keyPrefix: 'auth-register',
  skipSuccessfulRequests: false,
  message:
    'Se superó el límite temporal de registros desde esta dirección IP. Intenta nuevamente en unos minutos.',
});

module.exports = {
  createRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  resetAllRateLimiters,
};
