/**
 * Utilidades para construir respuestas JSON uniformes:
 * - Éxito: { ok: true, message, data }
 * - Error: { ok: false, message, errors }
 */

function sendSuccess(res, { statusCode = 200, message = 'Operación exitosa', data = null } = {}) {
  return res.status(statusCode).json({
    ok: true,
    message,
    data,
  });
}

function sendError(res, { statusCode = 500, message = 'Error interno del servidor', errors = [] } = {}) {
  return res.status(statusCode).json({
    ok: false,
    message,
    errors: Array.isArray(errors) ? errors : [errors],
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
