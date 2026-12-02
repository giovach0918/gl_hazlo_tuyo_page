const cuponModel = require('../models/cupon.model');
const clienteModel = require('../models/cliente.model');
const productoModel = require('../models/producto.model');
const { AppError } = require('../middlewares/error.middleware');

const WELCOME_DISCOUNT_PERCENT = 10;

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function serializePublicCupon(row) {
  if (!row) return null;
  return {
    id_cupon: Number(row.id_cupon),
    codigo: row.codigo,
    descripcion: row.descripcion ?? null,
    porcentaje_descuento: Number(row.porcentaje_descuento),
    monto_minimo: Number(row.monto_minimo),
    solo_registrados: Boolean(row.solo_registrados),
    activo: Boolean(row.activo),
    fecha_inicio: row.fecha_inicio,
    fecha_fin: row.fecha_fin ?? null,
  };
}

function serializeCupon(row) {
  if (!row) return null;
  return {
    id_cupon: Number(row.id_cupon),
    codigo: row.codigo,
    descripcion: row.descripcion ?? null,
    porcentaje_descuento: Number(row.porcentaje_descuento),
    monto_minimo: Number(row.monto_minimo),
    solo_registrados: Boolean(row.solo_registrados),
    activo: Boolean(row.activo),
    usos_maximos:
      row.usos_maximos !== null && row.usos_maximos !== undefined
        ? Number(row.usos_maximos)
        : null,
    usos_actuales: Number(row.usos_actuales),
    fecha_inicio: row.fecha_inicio,
    fecha_fin: row.fecha_fin ?? null,
    fecha_creacion: row.fecha_creacion,
  };
}

/**
 * Valida todas las reglas de elegibilidad de un cupón.
 * Lanza AppError si no cumple alguna condición.
 */
function assertCuponElegible(cupon, { isAuthenticated, subtotal = null } = {}) {
  if (!cupon) {
    throw new AppError('El cupón ingresado no existe.', 404);
  }

  if (!Boolean(cupon.activo)) {
    throw new AppError('El cupón ingresado no está activo.', 400);
  }

  const now = new Date();
  if (cupon.fecha_inicio && now < new Date(cupon.fecha_inicio)) {
    throw new AppError('El cupón aún no se encuentra vigente.', 400);
  }
  if (cupon.fecha_fin && now > new Date(cupon.fecha_fin)) {
    throw new AppError('El cupón ha expirado.', 400);
  }

  const usosMaximos =
    cupon.usos_maximos !== null && cupon.usos_maximos !== undefined
      ? Number(cupon.usos_maximos)
      : null;
  const usosActuales = Number(cupon.usos_actuales || 0);
  if (usosMaximos !== null && usosActuales >= usosMaximos) {
    throw new AppError('El cupón alcanzó su límite máximo de usos.', 400);
  }

  if (Boolean(cupon.solo_registrados) && !isAuthenticated) {
    throw new AppError(
      'Este cupón es exclusivo para clientes registrados. Inicia sesión para aplicarlo.',
      403
    );
  }

  const montoMinimo = Number(cupon.monto_minimo || 0);
  if (subtotal !== null && subtotal !== undefined) {
    const subtotalNum = Number(subtotal);
    if (!Number.isFinite(subtotalNum) || subtotalNum < 0) {
      throw new AppError('El subtotal proporcionado no es válido.', 400);
    }
    if (subtotalNum < montoMinimo) {
      throw new AppError(
        `El cupón ${cupon.codigo} requiere un monto mínimo de $${montoMinimo.toLocaleString('es-CO')} COP.`,
        400
      );
    }
  }

  return serializeCupon(cupon);
}

const cuponService = {
  WELCOME_DISCOUNT_PERCENT,
  serializeCupon,
  serializePublicCupon,
  assertCuponElegible,

  async listActive(user = null) {
    const includeSoloRegistrados = Boolean(user && user.id_cliente);
    const rows = await cuponModel.findActiveVigentes({ includeSoloRegistrados });
    return rows.map(serializePublicCupon);
  },

  async validateCoupon(payload = {}, user = null) {
    const codigo = String(payload.codigo || '').trim().toUpperCase();
    if (!codigo) {
      throw new AppError('Debes ingresar un código de cupón.', 400);
    }

    let subtotalEvaluado = null;

    // Si el frontend envía ítems del carrito, calculamos el subtotal real desde la BD
    if (Array.isArray(payload.items) && payload.items.length > 0) {
      let acc = 0;
      for (const item of payload.items) {
        const sku = String(item.sku_producto || '').trim().toUpperCase();
        const cantidad = Number(item.cantidad);
        if (!sku || !Number.isInteger(cantidad) || cantidad <= 0) {
          throw new AppError('Los ítems enviados para validar el cupón son inválidos.', 400);
        }
        const prod = await productoModel.findBySku(sku);
        if (!prod) {
          throw new AppError(`El producto ${sku} no existe.`, 404);
        }
        acc += Number(prod.precio) * cantidad;
      }
      subtotalEvaluado = round2(acc);
    } else if (payload.subtotal !== undefined && payload.subtotal !== null && payload.subtotal !== '') {
      subtotalEvaluado = Number(payload.subtotal);
    }

    const cuponRow = await cuponModel.findByCodigo(codigo);
    const cupon = assertCuponElegible(cuponRow, {
      isAuthenticated: Boolean(user),
      subtotal: subtotalEvaluado,
    });

    let descuentoBienvenidaDisponible = false;
    if (user && user.id_cliente) {
      const cliente = await clienteModel.findById(user.id_cliente);
      if (cliente) {
        descuentoBienvenidaDisponible = !Boolean(cliente.descuento_bienvenida_usado);
      }
    }

    // Regla no acumulable: en 1.ª compra gana el mayor descuento entre bienvenida (10 %) y cupón
    let tipoDescuentoEfectivo = 'cupon';
    let porcentajeEfectivo = cupon.porcentaje_descuento;
    let nota = `Cupón ${cupon.codigo} válido (${cupon.porcentaje_descuento} %).`;

    if (descuentoBienvenidaDisponible) {
      if (cupon.porcentaje_descuento > WELCOME_DISCOUNT_PERCENT) {
        tipoDescuentoEfectivo = 'cupon';
        porcentajeEfectivo = cupon.porcentaje_descuento;
        nota = `El cupón ${cupon.codigo} (${cupon.porcentaje_descuento} %) supera tu 10 % de bienvenida. Se aplicará el cupón (no acumulable) y conservarás tu beneficio de bienvenida disponible.`;
      } else {
        tipoDescuentoEfectivo = 'primera_compra';
        porcentajeEfectivo = WELCOME_DISCOUNT_PERCENT;
        nota = `Tienes activo tu 10 % de primera compra, que es mayor o igual al cupón ${cupon.codigo} (${cupon.porcentaje_descuento} %). Al confirmar se aplicará tu 10 % sin consumir el cupón.`;
      }
    }

    const descuentoEstimado =
      subtotalEvaluado !== null ? round2((subtotalEvaluado * porcentajeEfectivo) / 100) : null;
    const totalEstimado =
      subtotalEvaluado !== null ? round2(Math.max(0, subtotalEvaluado - descuentoEstimado)) : null;

    return {
      valido: true,
      cupon: serializePublicCupon(cupon),
      descuento_bienvenida_disponible: descuentoBienvenidaDisponible,
      tipo_descuento_aplicable: tipoDescuentoEfectivo,
      porcentaje_aplicable: porcentajeEfectivo,
      subtotal_evaluado: subtotalEvaluado,
      descuento_estimado: descuentoEstimado,
      total_estimado: totalEstimado,
      nota,
    };
  },

  async listAll() {
    const rows = await cuponModel.findAll();
    return rows.map(serializeCupon);
  },

  async create(payload = {}) {
    const codigo = String(payload.codigo || '').trim().toUpperCase();
    const descripcion =
      payload.descripcion !== undefined && payload.descripcion !== null
        ? String(payload.descripcion).trim() || null
        : null;
    const porcentaje_descuento = Number(payload.porcentaje_descuento);
    const monto_minimo = payload.monto_minimo !== undefined ? Number(payload.monto_minimo) : 0;
    const solo_registrados = Boolean(payload.solo_registrados);
    const activo = payload.activo !== undefined ? Boolean(payload.activo) : true;
    const usos_maximos =
      payload.usos_maximos !== undefined && payload.usos_maximos !== null && payload.usos_maximos !== ''
        ? Number(payload.usos_maximos)
        : null;
    const fecha_inicio = payload.fecha_inicio || null;
    const fecha_fin = payload.fecha_fin || null;

    const errors = [];
    if (!codigo || codigo.length < 3 || codigo.length > 50 || /\s/.test(codigo)) {
      errors.push('El código del cupón debe tener entre 3 y 50 caracteres sin espacios.');
    }
    if (!Number.isFinite(porcentaje_descuento) || porcentaje_descuento <= 0 || porcentaje_descuento > 100) {
      errors.push('El porcentaje_descuento debe ser mayor a 0 y menor o igual a 100.');
    }
    if (!Number.isFinite(monto_minimo) || monto_minimo < 0) {
      errors.push('El monto_minimo debe ser mayor o igual a 0.');
    }
    if (usos_maximos !== null && (!Number.isInteger(usos_maximos) || usos_maximos <= 0)) {
      errors.push('usos_maximos debe ser nulo o un entero mayor a 0.');
    }
    if (fecha_inicio && fecha_fin && new Date(fecha_fin) < new Date(fecha_inicio)) {
      errors.push('fecha_fin no puede ser anterior a fecha_inicio.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos del cupón inválidos.', 400, errors);
    }

    const dup = await cuponModel.findByCodigo(codigo);
    if (dup) {
      throw new AppError(`Ya existe un cupón con el código ${codigo}.`, 409);
    }

    const idCupon = await cuponModel.create({
      codigo,
      descripcion,
      porcentaje_descuento,
      monto_minimo,
      solo_registrados,
      activo,
      usos_maximos,
      fecha_inicio,
      fecha_fin,
    });

    const created = await cuponModel.findById(idCupon);
    return serializeCupon(created);
  },

  async update(idCupon, payload = {}) {
    const id = Number(idCupon);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID de cupón inválido.', 400);
    }

    const current = await cuponModel.findById(id);
    if (!current) {
      throw new AppError('Cupón no encontrado.', 404);
    }

    const codigo =
      payload.codigo !== undefined ? String(payload.codigo).trim().toUpperCase() : current.codigo;
    const descripcion =
      payload.descripcion !== undefined
        ? payload.descripcion === null
          ? null
          : String(payload.descripcion).trim() || null
        : current.descripcion;
    const porcentaje_descuento =
      payload.porcentaje_descuento !== undefined
        ? Number(payload.porcentaje_descuento)
        : Number(current.porcentaje_descuento);
    const monto_minimo =
      payload.monto_minimo !== undefined
        ? Number(payload.monto_minimo)
        : Number(current.monto_minimo);
    const solo_registrados =
      payload.solo_registrados !== undefined
        ? Boolean(payload.solo_registrados)
        : Boolean(current.solo_registrados);
    const activo = payload.activo !== undefined ? Boolean(payload.activo) : Boolean(current.activo);
    const usos_maximos =
      payload.usos_maximos !== undefined
        ? payload.usos_maximos === null || payload.usos_maximos === ''
          ? null
          : Number(payload.usos_maximos)
        : current.usos_maximos;
    const fecha_inicio = payload.fecha_inicio !== undefined ? payload.fecha_inicio : current.fecha_inicio;
    const fecha_fin = payload.fecha_fin !== undefined ? payload.fecha_fin : current.fecha_fin;

    const errors = [];
    if (!codigo || codigo.length < 3 || codigo.length > 50 || /\s/.test(codigo)) {
      errors.push('El código del cupón es inválido.');
    }
    if (!Number.isFinite(porcentaje_descuento) || porcentaje_descuento <= 0 || porcentaje_descuento > 100) {
      errors.push('El porcentaje_descuento debe estar entre 0.01 y 100.');
    }
    if (!Number.isFinite(monto_minimo) || monto_minimo < 0) {
      errors.push('El monto_minimo debe ser mayor o igual a 0.');
    }
    if (usos_maximos !== null && (!Number.isInteger(usos_maximos) || usos_maximos <= 0)) {
      errors.push('usos_maximos debe ser nulo o un entero mayor a 0.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de actualización del cupón inválidos.', 400, errors);
    }

    if (codigo !== current.codigo) {
      const dup = await cuponModel.findByCodigo(codigo);
      if (dup && Number(dup.id_cupon) !== id) {
        throw new AppError(`Ya existe otro cupón con el código ${codigo}.`, 409);
      }
    }

    await cuponModel.update(id, {
      codigo,
      descripcion,
      porcentaje_descuento,
      monto_minimo,
      solo_registrados,
      activo,
      usos_maximos,
      fecha_inicio,
      fecha_fin,
    });

    const updated = await cuponModel.findById(id);
    return serializeCupon(updated);
  },

  async remove(idCupon) {
    const id = Number(idCupon);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID de cupón inválido.', 400);
    }

    const current = await cuponModel.findById(id);
    if (!current) {
      throw new AppError('Cupón no encontrado.', 404);
    }

    await cuponModel.remove(id);
    return { id_cupon: id, eliminado: true };
  },
};

module.exports = cuponService;
