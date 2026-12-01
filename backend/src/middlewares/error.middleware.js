const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');

class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=400]
   * @param {Array<string|object>} [errors=[]]
   */
  constructor(message, statusCode = 400, errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = Array.isArray(errors) ? errors : [errors];
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404));
}

function mapKnownErrors(err) {
  if (err instanceof AppError) {
    return err;
  }

  // JSON malformado en el cuerpo de la petición
  if (err && err.type === 'entity.parse.failed') {
    return new AppError('El cuerpo JSON enviado no es válido.', 400);
  }

  // Errores de JWT
  if (err && err.name === 'JsonWebTokenError') {
    return new AppError('Token de autenticación inválido.', 401);
  }
  if (err && err.name === 'TokenExpiredError') {
    return new AppError('Tu sesión ha expirado. Inicia sesión nuevamente.', 401);
  }

  // Errores conocidos de MySQL2 (nunca exponer SQL crudo)
  if (err && err.code === 'ER_DUP_ENTRY') {
    return new AppError('Ya existe un registro con los mismos datos únicos.', 409);
  }
  if (err && err.code === 'ER_ROW_IS_REFERENCED_2') {
    return new AppError('No se puede eliminar el registro porque está referenciado por otros datos.', 409);
  }
  if (err && err.code === 'ER_NO_REFERENCED_ROW_2') {
    return new AppError('La referencia relacionada no existe.', 400);
  }
  if (err && err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return new AppError('Uno o más valores incumplen las reglas de validación de datos.', 400);
  }

  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const knownError = mapKnownErrors(err);

  if (knownError) {
    return sendError(res, {
      statusCode: knownError.statusCode,
      message: knownError.message,
      errors: knownError.errors,
    });
  }

  if (!env.isProduction) {
    // Registro controlado solo en consola del servidor en entornos no productivos
    console.error('[Error no controlado]', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: 'Error interno del servidor',
    errors: env.isProduction ? [] : [err.message || 'Error inesperado'],
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
