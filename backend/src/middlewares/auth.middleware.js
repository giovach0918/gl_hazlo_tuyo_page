const { verifyToken } = require('../utils/jwt.util');
const clienteModel = require('../models/cliente.model');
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
 * Construye el mensaje uniforme de cuenta suspendida.
 * @param {string|null} motivo
 * @returns {string}
 */
function buildSuspendedAccountMessage(motivo) {
  const cleanMotivo = motivo ? String(motivo).trim() : '';
  return cleanMotivo
    ? `Tu cuenta se encuentra suspendida: ${cleanMotivo}`
    : 'Tu cuenta se encuentra suspendida. Contacta al equipo de soporte de GL Hazlo Tuyo.';
}

/**
 * Middleware de autenticación obligatoria para rutas privadas.
 * Verifica la firma JWT y valida en MySQL que la cuenta exista, esté activa (`activo = TRUE`)
 * y sincroniza el `rol` actual en tiempo real.
 */
async function authMiddleware(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Autenticación requerida. Inicia sesión para continuar.', 401));
    }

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

module.exports = authMiddleware;
module.exports.extractBearerToken = extractBearerToken;
module.exports.buildSuspendedAccountMessage = buildSuspendedAccountMessage;
