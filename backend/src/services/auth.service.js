const clienteModel = require('../models/cliente.model');
const { hashPassword, comparePassword } = require('../utils/password.util');
const { signToken } = require('../utils/jwt.util');
const { AppError } = require('../middlewares/error.middleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeCliente(row) {
  if (!row) return null;
  const descuentoBienvenidaUsado = Boolean(row.descuento_bienvenida_usado);
  return {
    id_cliente: Number(row.id_cliente),
    documento: row.documento,
    nombres: row.nombres,
    apellidos: row.apellidos,
    telefono: row.telefono ?? null,
    correo: row.correo,
    direccion: row.direccion ?? null,
    rol: row.rol,
    descuento_bienvenida_usado: descuentoBienvenidaUsado,
    descuento_bienvenida_disponible: !descuentoBienvenidaUsado,
    acepta_novedades: Boolean(row.acepta_novedades),
    fecha_registro: row.fecha_registro,
  };
}

const authService = {
  sanitizeCliente,

  async register(payload = {}) {
    const errors = [];

    const documento = String(payload.documento || '').trim();
    const nombres = String(payload.nombres || '').trim();
    const apellidos = String(payload.apellidos || '').trim();
    const correo = String(payload.correo || '').trim().toLowerCase();
    const telefono = payload.telefono !== undefined && payload.telefono !== null ? String(payload.telefono).trim() || null : null;
    const direccion = payload.direccion !== undefined && payload.direccion !== null ? String(payload.direccion).trim() || null : null;
    const password = String(payload.password || '');
    const aceptaNovedades = payload.acepta_novedades !== undefined ? Boolean(payload.acepta_novedades) : true;

    if (!documento || documento.length < 5 || documento.length > 20) {
      errors.push('El documento es obligatorio y debe tener entre 5 y 20 caracteres.');
    }
    if (!nombres || nombres.length < 2 || nombres.length > 100) {
      errors.push('Los nombres son obligatorios y deben tener entre 2 y 100 caracteres.');
    }
    if (!apellidos || apellidos.length < 2 || apellidos.length > 100) {
      errors.push('Los apellidos son obligatorios y deben tener entre 2 y 100 caracteres.');
    }
    if (!correo || !EMAIL_REGEX.test(correo) || correo.length > 150) {
      errors.push('Ingresa un correo electrónico válido.');
    }
    if (password.length < 8 || password.length > 100) {
      errors.push('La contraseña debe tener al menos 8 caracteres.');
    }
    if (telefono && telefono.length > 20) {
      errors.push('El teléfono no puede exceder los 20 caracteres.');
    }
    if (direccion && direccion.length > 255) {
      errors.push('La dirección no puede exceder los 255 caracteres.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de registro inválidos.', 400, errors);
    }

    const [existingByCorreo, existingByDocumento] = await Promise.all([
      clienteModel.findByCorreo(correo),
      clienteModel.findByDocumento(documento),
    ]);

    if (existingByCorreo) {
      throw new AppError('Ya existe una cuenta registrada con este correo electrónico.', 409);
    }
    if (existingByDocumento) {
      throw new AppError('Ya existe una cuenta registrada con este número de documento.', 409);
    }

    const passwordHash = await hashPassword(password);

    // El rol de auto-registro SIEMPRE es 'cliente' (nunca confiar en rol enviado por el frontend)
    const idCliente = await clienteModel.create({
      documento,
      nombres,
      apellidos,
      telefono,
      correo,
      direccion,
      password_hash: passwordHash,
      rol: 'cliente',
      acepta_novedades: aceptaNovedades,
    });

    const created = await clienteModel.findById(idCliente);
    const cliente = sanitizeCliente(created);
    const token = signToken(cliente);

    return { token, cliente };
  },

  async login(payload = {}) {
    const correo = String(payload.correo || '').trim().toLowerCase();
    const password = String(payload.password || '');

    if (!correo || !password) {
      throw new AppError('Debes ingresar correo y contraseña.', 400);
    }

    const userRecord = await clienteModel.findByCorreoWithPassword(correo);
    if (!userRecord) {
      throw new AppError('Credenciales inválidas.', 401);
    }

    const passwordMatches = await comparePassword(password, userRecord.password_hash);
    if (!passwordMatches) {
      throw new AppError('Credenciales inválidas.', 401);
    }

    const cliente = sanitizeCliente(userRecord);
    const token = signToken(cliente);

    return { token, cliente };
  },

  async getAuthenticatedUser(idCliente) {
    const userRecord = await clienteModel.findById(idCliente);
    if (!userRecord) {
      throw new AppError('Usuario autenticado no encontrado.', 404);
    }
    return sanitizeCliente(userRecord);
  },
};

module.exports = authService;
