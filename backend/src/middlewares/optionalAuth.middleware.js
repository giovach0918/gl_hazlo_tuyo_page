const { verifyToken } = require('../utils/jwt.util');
const { extractBearerToken } = require('./auth.middleware');
const { AppError } = require('./error.middleware');

/**
 * Middleware de autenticación opcional:
 * - Si no existe encabezado Authorization, permite continuar como invitado (req.user = null).
 * - Si existe encabezado Authorization, exige un JWT válido y adjunta req.user.
 */
function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || String(authHeader).trim() === '') {
      req.user = null;
      return next();
    }

    const token = extractBearerToken(req);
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

module.exports = optionalAuthMiddleware;
