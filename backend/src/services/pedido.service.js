const { pool } = require('../config/db');
const clienteModel = require('../models/cliente.model');
const direccionModel = require('../models/direccion.model');
const productoModel = require('../models/producto.model');
const cuponModel = require('../models/cupon.model');
const pedidoModel = require('../models/pedido.model');
const { formatDireccionCompleta } = require('./direccion.service');
const { assertCuponElegible, WELCOME_DISCOUNT_PERCENT } = require('./cupon.service');
const { generateCodigoGuia } = require('../utils/guia.util');
const { buildSuspendedAccountMessage } = require('../middlewares/auth.middleware');
const { AppError } = require('../middlewares/error.middleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ESTADOS_PERMITIDOS = [
  'Pendiente',
  'Confirmado',
  'En Preparación',
  'Enviado',
  'Entregado',
  'Cancelado',
];

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function serializeDetalle(row) {
  return {
    id_detalle: Number(row.id_detalle),
    id_pedido: Number(row.id_pedido),
    sku_producto: row.sku_producto,
    nombre_producto: row.nombre_producto ?? null,
    producto_slug: row.producto_slug ?? null,
    producto_imagen: row.producto_imagen ?? null,
    variante: row.variante,
    cantidad: Number(row.cantidad),
    precio_unitario: Number(row.precio_unitario),
    subtotal: Number(row.subtotal),
  };
}

function serializePedido(row, detalles = []) {
  if (!row) return null;
  return {
    id_pedido: Number(row.id_pedido),
    codigo_guia: row.codigo_guia,
    fecha_orden: row.fecha_orden,
    estado: row.estado,
    id_cliente: row.id_cliente !== null && row.id_cliente !== undefined ? Number(row.id_cliente) : null,
    es_invitado: row.id_cliente === null || row.id_cliente === undefined,
    nombre_destinatario: row.nombre_destinatario,
    documento_destinatario: row.documento_destinatario,
    telefono_contacto: row.telefono_contacto,
    correo_contacto: row.correo_contacto,
    direccion_envio: row.direccion_envio,
    subtotal: Number(row.subtotal),
    descuento_aplicado: Number(row.descuento_aplicado),
    porcentaje_descuento: Number(row.porcentaje_descuento),
    tipo_descuento: row.tipo_descuento,
    id_cupon: row.id_cupon !== null && row.id_cupon !== undefined ? Number(row.id_cupon) : null,
    codigo_cupon: row.codigo_cupon ?? null,
    total: Number(row.total),
    detalles: detalles.map(serializeDetalle),
  };
}

function buildTrackingTimeline(estado, fechaOrden) {
  if (estado === 'Cancelado') {
    return [
      {
        paso: 'Pedido Registrado',
        estado: 'Pendiente',
        completado: true,
        actual: false,
        fecha: fechaOrden,
      },
      {
        paso: 'Pedido Cancelado',
        estado: 'Cancelado',
        completado: true,
        actual: true,
        fecha: null,
      },
    ];
  }

  const steps = [
    { paso: 'Pedido Recibido', estado: 'Pendiente' },
    { paso: 'Orden Confirmada', estado: 'Confirmado' },
    { paso: 'En Preparación (Bodega GL)', estado: 'En Preparación' },
    { paso: 'Enviado (Coordinadora / Servientrega)', estado: 'Enviado' },
    { paso: 'Entregado al Cliente', estado: 'Entregado' },
  ];

  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.estado.toLowerCase() === String(estado || '').toLowerCase())
  );

  return steps.map((step, index) => ({
    paso: step.paso,
    estado: step.estado,
    completado: index <= currentIdx,
    actual: index === currentIdx,
    fecha: index === 0 ? fechaOrden : null,
  }));
}

function validateAndNormalizeItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('El pedido debe contener al menos un producto en items.', 400);
  }

  const errors = [];
  const normalized = [];

  rawItems.forEach((item, index) => {
    const sku_producto = String(item?.sku_producto || '').trim().toUpperCase();
    const cantidad = Number(item?.cantidad);
    const variante = String(item?.variante || 'Estándar').trim().slice(0, 100) || 'Estándar';

    if (!sku_producto) {
      errors.push(`Ítem #${index + 1}: sku_producto es obligatorio.`);
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      errors.push(`Ítem #${index + 1}: cantidad debe ser un número entero mayor a 0.`);
    }

    normalized.push({ sku_producto, cantidad, variante });
  });

  if (errors.length > 0) {
    throw new AppError('Los productos enviados en el pedido son inválidos.', 400, errors);
  }

  return normalized;
}

function validateShippingData(payload, clienteRecord) {
  const nombreDefault = clienteRecord
    ? `${clienteRecord.nombres} ${clienteRecord.apellidos}`.trim()
    : '';

  const nombre_destinatario = String(
    payload.nombre_destinatario !== undefined && String(payload.nombre_destinatario).trim() !== ''
      ? payload.nombre_destinatario
      : nombreDefault
  ).trim();

  const documento_destinatario = String(
    payload.documento_destinatario !== undefined &&
      String(payload.documento_destinatario).trim() !== ''
      ? payload.documento_destinatario
      : clienteRecord?.documento || ''
  ).trim();

  const telefono_contacto = String(
    payload.telefono_contacto !== undefined && String(payload.telefono_contacto).trim() !== ''
      ? payload.telefono_contacto
      : clienteRecord?.telefono || ''
  ).trim();

  const correo_contacto = String(
    payload.correo_contacto !== undefined && String(payload.correo_contacto).trim() !== ''
      ? payload.correo_contacto
      : clienteRecord?.correo || ''
  )
    .trim()
    .toLowerCase();

  const direccion_envio = String(
    payload.direccion_envio !== undefined && String(payload.direccion_envio).trim() !== ''
      ? payload.direccion_envio
      : clienteRecord?.direccion || ''
  ).trim();

  const errors = [];
  if (!nombre_destinatario || nombre_destinatario.length < 3 || nombre_destinatario.length > 150) {
    errors.push('nombre_destinatario es obligatorio (3 a 150 caracteres).');
  }
  if (!documento_destinatario || documento_destinatario.length < 5 || documento_destinatario.length > 20) {
    errors.push('documento_destinatario es obligatorio (5 a 20 caracteres).');
  }
  if (!telefono_contacto || telefono_contacto.length < 7 || telefono_contacto.length > 20) {
    errors.push('telefono_contacto es obligatorio (7 a 20 caracteres).');
  }
  if (!correo_contacto || !EMAIL_REGEX.test(correo_contacto) || correo_contacto.length > 150) {
    errors.push('correo_contacto es obligatorio y debe tener formato de correo válido.');
  }
  if (!direccion_envio || direccion_envio.length < 5 || direccion_envio.length > 400) {
    errors.push('direccion_envio es obligatoria (5 a 400 caracteres).');
  }

  if (errors.length > 0) {
    throw new AppError('Faltan datos obligatorios de envío o contacto.', 400, errors);
  }

  return {
    nombre_destinatario,
    documento_destinatario,
    telefono_contacto,
    correo_contacto,
    direccion_envio,
  };
}

async function generateUniqueCodigoGuia(connection) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateCodigoGuia();
    const exists = await pedidoModel.existsByCodigoGuia(candidate, connection);
    if (!exists) {
      return candidate;
    }
  }
  throw new AppError('No fue posible generar un código de guía único. Intenta nuevamente.', 500);
}

const pedidoService = {
  ESTADOS_PERMITIDOS,

  /**
   * Crea un pedido completo dentro de una transacción SQL con bloqueos FOR UPDATE.
   * Calcula precios, subtotales, descuentos y stock 100 % en el servidor.
   */
  async createOrder(payload = {}, authUser = null) {
    const items = validateAndNormalizeItems(payload.items);
    const codigoCuponInput = payload.codigo_cupon
      ? String(payload.codigo_cupon).trim().toUpperCase()
      : null;

    // Agrupar cantidades totales por SKU y ordenar alfabéticamente para prevenir deadlocks
    const qtyBySku = new Map();
    for (const item of items) {
      qtyBySku.set(item.sku_producto, (qtyBySku.get(item.sku_producto) || 0) + item.cantidad);
    }
    const sortedSkus = Array.from(qtyBySku.keys()).sort();

    const connection = await pool.getConnection();
    let transactionStarted = false;

    try {
      await connection.beginTransaction();
      transactionStarted = true;

      // 1. Bloquear cliente registrado si hay JWT (id_cliente NUNCA se toma del body)
      let clienteRecord = null;
      if (authUser && authUser.id_cliente) {
        clienteRecord = await clienteModel.findByIdForUpdate(authUser.id_cliente, connection);
        if (!clienteRecord) {
          throw new AppError('El cliente autenticado no existe.', 401);
        }
        if (clienteRecord.activo !== undefined && !Boolean(clienteRecord.activo)) {
          throw new AppError(buildSuspendedAccountMessage(clienteRecord.motivo_suspension), 403);
        }
      }

      // 2. Resolver libreta de direcciones si el cliente autenticado envía `id_direccion`
      let effectivePayload = { ...payload };
      if (
        clienteRecord &&
        payload.id_direccion !== undefined &&
        payload.id_direccion !== null &&
        payload.id_direccion !== ''
      ) {
        const idDir = Number(payload.id_direccion);
        if (!Number.isInteger(idDir) || idDir <= 0) {
          throw new AppError('El identificador id_direccion es inválido.', 400);
        }
        const savedDir = await direccionModel.findByIdAndCliente(
          idDir,
          clienteRecord.id_cliente,
          connection
        );
        if (!savedDir) {
          throw new AppError(
            'La dirección seleccionada no existe o no pertenece a tu cuenta.',
            404
          );
        }
        effectivePayload = {
          ...effectivePayload,
          nombre_destinatario:
            effectivePayload.nombre_destinatario || savedDir.nombre_destinatario,
          telefono_contacto:
            effectivePayload.telefono_contacto || savedDir.telefono_contacto,
          direccion_envio:
            effectivePayload.direccion_envio || formatDireccionCompleta(savedDir),
        };
      }

      // 2.1 Validar datos de envío (invitado exige los 5 campos; registrado hereda faltantes)
      const shipping = validateShippingData(effectivePayload, clienteRecord);

      // 3. Bloquear filas de productos con SELECT ... FOR UPDATE (ordenados por SKU)
      const lockedProducts = await productoModel.findBySkusForUpdate(sortedSkus, connection);
      const productMap = new Map(lockedProducts.map((p) => [p.sku_producto, p]));

      const missingSkus = sortedSkus.filter((sku) => !productMap.has(sku));
      if (missingSkus.length > 0) {
        throw new AppError(
          `Uno o más productos no existen: ${missingSkus.join(', ')}.`,
          404
        );
      }

      // 4. Validar stock agregado por SKU
      const stockErrors = [];
      for (const [sku, requiredQty] of qtyBySku.entries()) {
        const prod = productMap.get(sku);
        const available = Number(prod.stock);
        if (available < requiredQty) {
          stockErrors.push(
            `Stock insuficiente para "${prod.nombre_producto}" (${sku}): solicitado ${requiredQty}, disponible ${available}.`
          );
        }
      }
      if (stockErrors.length > 0) {
        throw new AppError('Stock insuficiente para completar el pedido.', 409, stockErrors);
      }

      // 5. Calcular precios reales y subtotal desde la BD (ignorando valores del cliente)
      const detallesACrear = [];
      let subtotalPedido = 0;

      for (const item of items) {
        const prod = productMap.get(item.sku_producto);
        const precioUnitario = Number(prod.precio);
        const subtotalLinea = round2(precioUnitario * item.cantidad);
        subtotalPedido = round2(subtotalPedido + subtotalLinea);

        detallesACrear.push({
          sku_producto: prod.sku_producto,
          variante: item.variante,
          cantidad: item.cantidad,
          precio_unitario: precioUnitario,
          subtotal: subtotalLinea,
        });
      }

      // 6. Validar cupón con SELECT ... FOR UPDATE si fue enviado
      let cuponValido = null;
      if (codigoCuponInput) {
        const lockedCupon = await cuponModel.findByCodigoForUpdate(codigoCuponInput, connection);
        cuponValido = assertCuponElegible(lockedCupon, {
          isAuthenticated: Boolean(clienteRecord),
          subtotal: subtotalPedido,
        });
      }

      // 7. Reglas oficiales de descuento (NO acumulables, 100 % en servidor)
      let tipoDescuento = 'ninguno';
      let porcentajeDescuento = 0;
      let idCuponAplicado = null;
      let debeMarcarBienvenidaUsado = false;
      let debeIncrementarUsoCupon = false;

      if (!clienteRecord) {
        // Caso Invitado (id_cliente = NULL): sin 10 % bienvenida; solo cupones públicos válidos
        if (cuponValido) {
          tipoDescuento = 'cupon';
          porcentajeDescuento = Number(cuponValido.porcentaje_descuento);
          idCuponAplicado = cuponValido.id_cupon;
          debeIncrementarUsoCupon = true;
        }
      } else {
        const bienvenidaUsado = Boolean(clienteRecord.descuento_bienvenida_usado);

        if (!bienvenidaUsado) {
          // 1.ª compra de cliente registrado (descuento_bienvenida_usado = FALSE)
          if (!cuponValido) {
            tipoDescuento = 'primera_compra';
            porcentajeDescuento = WELCOME_DISCOUNT_PERCENT;
            debeMarcarBienvenidaUsado = true;
          } else if (Number(cuponValido.porcentaje_descuento) > WELCOME_DISCOUNT_PERCENT) {
            // Cupón mayor al 10 %: aplica el cupón sin acumular y CONSERVA bienvenida disponible
            tipoDescuento = 'cupon';
            porcentajeDescuento = Number(cuponValido.porcentaje_descuento);
            idCuponAplicado = cuponValido.id_cupon;
            debeIncrementarUsoCupon = true;
            debeMarcarBienvenidaUsado = false;
          } else {
            // Cupón <= 10 %: prevalece el 10 % de bienvenida y NO consume el cupón
            tipoDescuento = 'primera_compra';
            porcentajeDescuento = WELCOME_DISCOUNT_PERCENT;
            idCuponAplicado = null;
            debeMarcarBienvenidaUsado = true;
            debeIncrementarUsoCupon = false;
          }
        } else {
          // 2.ª compra en adelante (descuento_bienvenida_usado = TRUE): sin 10 % automático
          if (cuponValido) {
            tipoDescuento = 'cupon';
            porcentajeDescuento = Number(cuponValido.porcentaje_descuento);
            idCuponAplicado = cuponValido.id_cupon;
            debeIncrementarUsoCupon = true;
          }
        }
      }

      const descuentoAplicado = round2((subtotalPedido * porcentajeDescuento) / 100);
      const totalPedido = round2(Math.max(0, subtotalPedido - descuentoAplicado));

      // 8. Generar código de guía único GL-XXXXXX
      const codigoGuia = await generateUniqueCodigoGuia(connection);

      // 9. Insertar cabecera del pedido
      const idPedido = await pedidoModel.createPedido(
        {
          estado: 'Pendiente',
          total: totalPedido,
          id_cliente: clienteRecord ? Number(clienteRecord.id_cliente) : null,
          nombre_destinatario: shipping.nombre_destinatario,
          documento_destinatario: shipping.documento_destinatario,
          telefono_contacto: shipping.telefono_contacto,
          correo_contacto: shipping.correo_contacto,
          direccion_envio: shipping.direccion_envio,
          codigo_guia: codigoGuia,
          subtotal: subtotalPedido,
          descuento_aplicado: descuentoAplicado,
          porcentaje_descuento: porcentajeDescuento,
          tipo_descuento: tipoDescuento,
          id_cupon: idCuponAplicado,
        },
        connection
      );

      // 10. Insertar líneas de detalle
      for (const det of detallesACrear) {
        await pedidoModel.createDetalle(
          {
            id_pedido: idPedido,
            ...det,
          },
          connection
        );
      }

      // 11. Descontar stock por cada SKU dentro de la misma transacción
      for (const [sku, qty] of qtyBySku.entries()) {
        const affected = await productoModel.decrementStock(sku, qty, connection);
        if (affected === 0) {
          throw new AppError(`Conflicto de inventario al descontar stock para ${sku}.`, 409);
        }
      }

      // 12. Actualizar flags de bienvenida o usos del cupón
      if (debeMarcarBienvenidaUsado && clienteRecord) {
        await clienteModel.markWelcomeDiscountUsed(clienteRecord.id_cliente, connection);
      }
      if (debeIncrementarUsoCupon && idCuponAplicado) {
        await cuponModel.incrementUsos(idCuponAplicado, connection);
      }

      await connection.commit();
      transactionStarted = false;

      // Recuperar pedido completo ya confirmado
      const [pedidoRow, detallesRows] = await Promise.all([
        pedidoModel.findById(idPedido),
        pedidoModel.findDetallesByPedidoId(idPedido),
      ]);

      const pedidoSerializado = serializePedido(pedidoRow, detallesRows);

      if (clienteRecord) {
        const descuentoUsadoActual = debeMarcarBienvenidaUsado
          ? true
          : Boolean(clienteRecord.descuento_bienvenida_usado);
        pedidoSerializado.cliente_beneficio = {
          descuento_bienvenida_usado: descuentoUsadoActual,
          descuento_bienvenida_disponible: !descuentoUsadoActual,
        };
      }

      return pedidoSerializado;
    } catch (error) {
      if (transactionStarted) {
        await connection.rollback();
      }
      throw error;
    } finally {
      connection.release();
    }
  },

  async trackByGuia(codigoGuiaRaw) {
    const codigoGuia = String(codigoGuiaRaw || '').trim().toUpperCase();
    if (!codigoGuia) {
      throw new AppError('Debes proporcionar un código de guía válido.', 400);
    }

    const pedido = await pedidoModel.findByCodigoGuia(codigoGuia);
    if (!pedido) {
      throw new AppError(`No se encontró ningún pedido con la guía ${codigoGuia}.`, 404);
    }

    const detalles = await pedidoModel.findDetallesByPedidoId(pedido.id_pedido);

    // Respuesta pública de rastreo sin exponer PII sensible (documento, correo, teléfono ni dirección exacta)
    return {
      codigo_guia: pedido.codigo_guia,
      estado: pedido.estado,
      fecha_orden: pedido.fecha_orden,
      destinatario: pedido.nombre_destinatario,
      transportadora: 'Coordinadora / Servientrega',
      subtotal: Number(pedido.subtotal),
      descuento_aplicado: Number(pedido.descuento_aplicado),
      porcentaje_descuento: Number(pedido.porcentaje_descuento),
      tipo_descuento: pedido.tipo_descuento,
      total: Number(pedido.total),
      detalles: detalles.map(serializeDetalle),
      historial: buildTrackingTimeline(pedido.estado, pedido.fecha_orden),
    };
  },

  async listByCliente(idCliente) {
    const pedidos = await pedidoModel.findByClienteId(idCliente);
    if (pedidos.length === 0) return [];

    const ids = pedidos.map((p) => Number(p.id_pedido));
    const allDetalles = await pedidoModel.findDetallesByPedidoIds(ids);

    const detallesByPedido = new Map();
    for (const d of allDetalles) {
      const pid = Number(d.id_pedido);
      if (!detallesByPedido.has(pid)) {
        detallesByPedido.set(pid, []);
      }
      detallesByPedido.get(pid).push(d);
    }

    return pedidos.map((p) => serializePedido(p, detallesByPedido.get(Number(p.id_pedido)) || []));
  },

  async getById(idPedidoRaw, authUser) {
    const idPedido = Number(idPedidoRaw);
    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      throw new AppError('ID de pedido inválido.', 400);
    }

    const pedido = await pedidoModel.findById(idPedido);
    if (!pedido) {
      throw new AppError('Pedido no encontrado.', 404);
    }

    const isOperator =
      authUser && (authUser.rol === 'admin' || authUser.rol === 'despachador');
    const isOwner =
      authUser &&
      pedido.id_cliente !== null &&
      Number(pedido.id_cliente) === Number(authUser.id_cliente);

    if (!isOperator && !isOwner) {
      throw new AppError('No tienes permisos para consultar este pedido.', 403);
    }

    const detalles = await pedidoModel.findDetallesByPedidoId(idPedido);
    return serializePedido(pedido, detalles);
  },

  async listAll(query = {}) {
    const estado = query.estado ? String(query.estado).trim() : undefined;
    if (estado && !ESTADOS_PERMITIDOS.includes(estado)) {
      throw new AppError(
        `Estado de filtro inválido. Valores permitidos: ${ESTADOS_PERMITIDOS.join(', ')}.`,
        400
      );
    }

    const pedidos = await pedidoModel.findAll({ estado });
    if (pedidos.length === 0) return [];

    const ids = pedidos.map((p) => Number(p.id_pedido));
    const allDetalles = await pedidoModel.findDetallesByPedidoIds(ids);
    const detallesByPedido = new Map();

    for (const d of allDetalles) {
      const pid = Number(d.id_pedido);
      if (!detallesByPedido.has(pid)) {
        detallesByPedido.set(pid, []);
      }
      detallesByPedido.get(pid).push(d);
    }

    return pedidos.map((p) => serializePedido(p, detallesByPedido.get(Number(p.id_pedido)) || []));
  },

  async updateStatus(idPedidoRaw, payload = {}, authUser = null) {
    const idPedido = Number(idPedidoRaw);
    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      throw new AppError('ID de pedido inválido.', 400);
    }

    const nuevoEstado = String(payload.estado || '').trim();
    if (!ESTADOS_PERMITIDOS.includes(nuevoEstado)) {
      throw new AppError(
        `Estado inválido. Valores permitidos: ${ESTADOS_PERMITIDOS.join(', ')}.`,
        400
      );
    }

    if (authUser && authUser.rol === 'despachador' && nuevoEstado === 'Cancelado') {
      throw new AppError(
        'El rol despachador solo puede gestionar estados logísticos de envío. La cancelación de pedidos requiere permisos de administrador.',
        403
      );
    }

    const connection = await pool.getConnection();
    let transactionStarted = false;

    try {
      await connection.beginTransaction();
      transactionStarted = true;

      const current = await pedidoModel.findByIdForUpdate(idPedido, connection);
      if (!current) {
        throw new AppError('Pedido no encontrado.', 404);
      }

      if (current.estado === 'Cancelado' && nuevoEstado !== 'Cancelado') {
        throw new AppError('Un pedido cancelado no puede reactivarse.', 409);
      }

      if (current.estado !== 'Cancelado' && nuevoEstado === 'Cancelado') {
        // Restaurar stock de los productos al cancelar el pedido
        const detalles = await pedidoModel.findDetallesByPedidoId(idPedido, connection);
        for (const det of detalles) {
          await productoModel.incrementStock(det.sku_producto, Number(det.cantidad), connection);
        }
      }

      await pedidoModel.updateEstado(idPedido, nuevoEstado, connection);
      await connection.commit();
      transactionStarted = false;

      const [updated, detalles] = await Promise.all([
        pedidoModel.findById(idPedido),
        pedidoModel.findDetallesByPedidoId(idPedido),
      ]);
      return serializePedido(updated, detalles);
    } catch (error) {
      if (transactionStarted) {
        await connection.rollback();
      }
      throw error;
    } finally {
      connection.release();
    }
  },
};

module.exports = pedidoService;
