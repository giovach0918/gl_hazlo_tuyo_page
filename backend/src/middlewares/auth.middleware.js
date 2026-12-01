const { verifyToken } = require('../utils/jwt.util');
const { AppError } = require('./error.middleware');

/**
 * Extrae el token Bearer del encabezado Authorization.
 * @param {import('express').Request} req
 * @returns {string|null}
 */
function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    throw new AppError('Formato de encabezado Authorization inválido. Use: Bearer <token>.', 401);
  }

  return parts[1];
}

/**
 * Middleware de autenticación obligatoria para rutas privadas.
 */
function authMiddleware(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Autenticación requerida. Inicia sesión para continuar.', 401));
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.id_cliente) {
      return next(new AppError('Token de autenticación inválido.', 401));
    }

    req.user = {
      id_cliente: Number(decoded.id_cliente),
      correo: decoded.correo,
      rol: decoded.rol,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authMiddleware;
module.exports.extractBearerToken = extractBearerToken;
