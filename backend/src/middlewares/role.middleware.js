const { AppError } = require('./error.middleware');

/**
 * Middleware de autorización por roles (ej. requireRole('admin')).
 * Debe ejecutarse después de authMiddleware.
 * @param  {...string} allowedRoles
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Autenticación requerida.', 401));
    }

    if (!allowedRoles.includes(req.user.rol)) {
      return next(new AppError('No tienes permisos para realizar esta acción.', 403));
    }

    return next();
  };
}

module.exports = requireRole;
