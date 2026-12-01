const clienteModel = require('../models/cliente.model');
const { sanitizeCliente } = require('./auth.service');
const { comparePassword, hashPassword } = require('../utils/password.util');
const { AppError } = require('../middlewares/error.middleware');

const clienteService = {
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
};

module.exports = clienteService;
