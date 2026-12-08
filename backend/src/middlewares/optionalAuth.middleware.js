const { verifyToken } = require('../utils/jwt.util');
const clienteModel = require('../models/cliente.model');
const { extractBearerToken, buildSuspendedAccountMessage } = require('./auth.middleware');
const { AppError } = require('./error.middleware');

/**
 * Middleware de autenticación opcional:
 * - Si no existe encabezado Authorization, permite continuar como invitado (req.user = null).
 * - Si existe encabezado Authorization, exige un JWT válido y verifica en MySQL que la cuenta
 *   exista y esté activa (`activo = TRUE`).
 */
async function optionalAuthMiddleware(req, res, next) {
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

    const dbUser = await clienteModel.findAuthStatusById(Number(decoded.id_cliente));
    if (!dbUser) {
      return next(new AppError('La cuenta asociada a esta sesión no existe.', 401));
    }

    if (!Boolean(dbUser.activo)) {
      return next(new AppError(buildSuspendedAccountMessage(dbUser.motivo_suspension), 403));
    }

    req.user = {
      id_cliente: Number(dbUser.id_cliente),
      correo: dbUser.correo,
      rol: dbUser.rol,
      activo: true,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = optionalAuthMiddleware;
