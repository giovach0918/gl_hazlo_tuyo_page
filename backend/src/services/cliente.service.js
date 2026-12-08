const clienteModel = require('../models/cliente.model');
const { sanitizeCliente } = require('./auth.service');
const { comparePassword, hashPassword } = require('../utils/password.util');
const { AppError } = require('../middlewares/error.middleware');

const ROLES_PERMITIDOS = ['cliente', 'admin', 'despachador'];

const clienteService = {
  ROLES_PERMITIDOS,

  async getProfile(idCliente) {
    const record = await clienteModel.findById(idCliente);
    if (!record) {
      throw new AppError('Cliente no encontrado.', 404);
    }
    return sanitizeCliente(record);
  },

  async updateProfile(idCliente, payload = {}) {
    const current = await clienteModel.findById(idCliente);
    if (!current) {
      throw new AppError('Cliente no encontrado.', 404);
    }

    const nombres =
      payload.nombres !== undefined ? String(payload.nombres).trim() : current.nombres;
    const apellidos =
      payload.apellidos !== undefined ? String(payload.apellidos).trim() : current.apellidos;
    const telefono =
      payload.telefono !== undefined
        ? payload.telefono === null
          ? null
          : String(payload.telefono).trim() || null
        : current.telefono;
    const direccion =
      payload.direccion !== undefined
        ? payload.direccion === null
          ? null
          : String(payload.direccion).trim() || null
        : current.direccion;
    const aceptaNovedades =
      payload.acepta_novedades !== undefined
        ? Boolean(payload.acepta_novedades)
        : Boolean(current.acepta_novedades);

    const errors = [];
    if (!nombres || nombres.length < 2 || nombres.length > 100) {
      errors.push('Los nombres deben tener entre 2 y 100 caracteres.');
    }
    if (!apellidos || apellidos.length < 2 || apellidos.length > 100) {
      errors.push('Los apellidos deben tener entre 2 y 100 caracteres.');
    }
    if (telefono && telefono.length > 20) {
      errors.push('El teléfono no puede exceder los 20 caracteres.');
    }
    if (direccion && direccion.length > 255) {
      errors.push('La dirección no puede exceder los 255 caracteres.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de perfil inválidos.', 400, errors);
    }

    await clienteModel.updateProfile(idCliente, {
      nombres,
      apellidos,
      telefono,
      direccion,
      acepta_novedades: aceptaNovedades,
    });

    const updated = await clienteModel.findById(idCliente);
    return sanitizeCliente(updated);
  },

  async changePassword(idCliente, payload = {}) {
    const passwordActual = String(payload.password_actual || '');
    const passwordNueva = String(payload.password_nueva || '');

    const errors = [];
    if (!passwordActual) {
      errors.push('Debes proporcionar tu contraseña actual.');
    }
    if (passwordNueva.length < 8 || passwordNueva.length > 100) {
      errors.push('La nueva contraseña debe tener al menos 8 caracteres.');
    }
    if (passwordActual && passwordNueva && passwordActual === passwordNueva) {
      errors.push('La nueva contraseña debe ser diferente a la actual.');
    }

    if (errors.length > 0) {
      throw new AppError('Error al validar el cambio de contraseña.', 400, errors);
    }

    const userRecord = await clienteModel.findByIdWithPassword(idCliente);
    if (!userRecord) {
      throw new AppError('Cliente no encontrado.', 404);
    }

    const matches = await comparePassword(passwordActual, userRecord.password_hash);
    if (!matches) {
      throw new AppError('La contraseña actual es incorrecta.', 401);
    }

    const newHash = await hashPassword(passwordNueva);
    await clienteModel.updatePasswordHash(idCliente, newHash);

    return { actualizado: true };
  },

  async listAll() {
    const rows = await clienteModel.findAll();
    return rows.map(sanitizeCliente);
  },

  /**
   * Suspende o reactiva una cuenta sin eliminar jamás su registro ni su historial de pedidos.
   */
  async updateAccountStatus(targetIdRaw, payload = {}, adminUser = null) {
    const targetId = Number(targetIdRaw);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      throw new AppError('ID de cliente inválido.', 400);
    }

    if (typeof payload.activo !== 'boolean') {
      throw new AppError('El campo booleano "activo" es obligatorio (true o false).', 400);
    }

    const motivo =
      payload.motivo_suspension !== undefined && payload.motivo_suspension !== null
        ? String(payload.motivo_suspension).trim() || null
        : null;

    if (motivo && motivo.length > 255) {
      throw new AppError('El motivo de suspensión no puede exceder los 255 caracteres.', 400);
    }

    const target = await clienteModel.findById(targetId);
    if (!target) {
      throw new AppError('Cliente no encontrado.', 404);
    }

    if (!payload.activo) {
      if (adminUser && Number(adminUser.id_cliente) === targetId) {
        throw new AppError('No puedes suspender tu propia cuenta activa.', 409);
      }

      if (target.rol === 'admin') {
        const remainingAdmins = await clienteModel.countActiveAdminsExcluding(targetId);
        if (remainingAdmins < 1) {
          throw new AppError(
            'No se puede suspender al único administrador activo del sistema.',
            409
          );
        }
      }
    }

    await clienteModel.updateAccountStatus(targetId, {
      activo: payload.activo,
      motivo_suspension: payload.activo ? null : motivo,
    });

    const updated = await clienteModel.findById(targetId);
    return sanitizeCliente(updated);
  },

  /**
   * Asigna o cambia el rol operativo de una cuenta ('cliente' | 'despachador' | 'admin').
   */
  async updateRole(targetIdRaw, payload = {}, adminUser = null) {
    const targetId = Number(targetIdRaw);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      throw new AppError('ID de cliente inválido.', 400);
    }

    const nuevoRol = String(payload.rol || '').trim().toLowerCase();
    if (!ROLES_PERMITIDOS.includes(nuevoRol)) {
      throw new AppError(
        `Rol inválido. Valores permitidos: ${ROLES_PERMITIDOS.join(', ')}.`,
        400
      );
    }

    const target = await clienteModel.findById(targetId);
    if (!target) {
      throw new AppError('Cliente no encontrado.', 404);
    }

    if (target.rol === 'admin' && nuevoRol !== 'admin') {
      if (adminUser && Number(adminUser.id_cliente) === targetId) {
        throw new AppError('No puedes retirarte a ti mismo el rol de administrador.', 409);
      }

      const remainingAdmins = await clienteModel.countActiveAdminsExcluding(targetId);
      if (remainingAdmins < 1) {
        throw new AppError(
          'El sistema debe conservar al menos un administrador activo.',
          409
        );
      }
    }

    await clienteModel.updateRole(targetId, nuevoRol);
    const updated = await clienteModel.findById(targetId);
    return sanitizeCliente(updated);
  },

  /**
   * Desbloquea manualmente una cuenta bloqueada por intentos fallidos de inicio de sesión.
   */
  async unlockLogin(targetIdRaw) {
    const targetId = Number(targetIdRaw);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      throw new AppError('ID de cliente inválido.', 400);
    }

    const target = await clienteModel.findById(targetId);
    if (!target) {
      throw new AppError('Cliente no encontrado.', 404);
    }

    await clienteModel.resetLoginAttempts(targetId);
    const updated = await clienteModel.findById(targetId);
    return sanitizeCliente(updated);
  },
};

module.exports = clienteService;
