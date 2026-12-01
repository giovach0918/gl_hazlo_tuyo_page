const { pool } = require('../config/db');

const PEDIDO_SELECT = `
  SELECT
    p.id_pedido,
    p.fecha_orden,
    p.estado,
    p.total,
    p.id_cliente,
    p.nombre_destinatario,
    p.documento_destinatario,
    p.telefono_contacto,
    p.correo_contacto,
    p.direccion_envio,
    p.codigo_guia,
    p.subtotal,
    p.descuento_aplicado,
    p.porcentaje_descuento,
    p.tipo_descuento,
    p.id_cupon,
    c.codigo AS codigo_cupon
  FROM pedido p
  LEFT JOIN cupon c ON c.id_cupon = p.id_cupon
`;

const pedidoModel = {
  async createPedido(
    {
      estado = 'Pendiente',
      total,
      id_cliente = null,
      nombre_destinatario,
      documento_destinatario,
      telefono_contacto,
      correo_contacto,
      direccion_envio,
      codigo_guia,
      subtotal,
      descuento_aplicado = 0,
      porcentaje_descuento = 0,
      tipo_descuento = 'ninguno',
      id_cupon = null,
    },
    executor
  ) {
    const [result] = await executor.query(
      `INSERT INTO pedido (
         estado,
         total,
         id_cliente,
         nombre_destinatario,
         documento_destinatario,
         telefono_contacto,
         correo_contacto,
         direccion_envio,
         codigo_guia,
         subtotal,
         descuento_aplicado,
         porcentaje_descuento,
         tipo_descuento,
         id_cupon
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        estado,
        total,
        id_cliente,
        nombre_destinatario,
        documento_destinatario,
        telefono_contacto,
        correo_contacto,
        direccion_envio,
        codigo_guia,
        subtotal,
        descuento_aplicado,
        porcentaje_descuento,
        tipo_descuento,
        id_cupon,
      ]
    );
    return result.insertId;
  },

  async createDetalle(
    { id_pedido, sku_producto, variante = 'Estándar', cantidad, precio_unitario, subtotal },
    executor
  ) {
    const [result] = await executor.query(
      `INSERT INTO detalle_pedido (
         id_pedido,
         sku_producto,
         variante,
         cantidad,
         precio_unitario,
         subtotal
       ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id_pedido, sku_producto, variante, cantidad, precio_unitario, subtotal]
    );
    return result.insertId;
  },

  async existsByCodigoGuia(codigoGuia, executor) {
    const [rows] = await executor.query(
      `SELECT 1 AS existe FROM pedido WHERE codigo_guia = ? LIMIT 1`,
      [codigoGuia]
    );
    return rows.length > 0;
  },

  async findById(idPedido, executor = pool) {
    const [rows] = await executor.query(
      `${PEDIDO_SELECT}
       WHERE p.id_pedido = ?
       LIMIT 1`,
      [idPedido]
    );
    return rows[0] || null;
  },

  async findByIdForUpdate(idPedido, executor) {
    const [rows] = await executor.query(
      `SELECT
         id_pedido,
         estado,
         id_cliente,
         codigo_guia
       FROM pedido
       WHERE id_pedido = ?
       FOR UPDATE`,
      [idPedido]
    );
    return rows[0] || null;
  },

  async findByCodigoGuia(codigoGuia, executor = pool) {
    const [rows] = await executor.query(
      `${PEDIDO_SELECT}
       WHERE p.codigo_guia = ?
       LIMIT 1`,
      [codigoGuia]
    );
    return rows[0] || null;
  },

  async findByClienteId(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `${PEDIDO_SELECT}
       WHERE p.id_cliente = ?
       ORDER BY p.fecha_orden DESC, p.id_pedido DESC`,
      [idCliente]
    );
    return rows;
  },

  async findAll({ estado } = {}, executor = pool) {
    const params = [];
    let whereClause = '';
    if (estado) {
      whereClause = 'WHERE p.estado = ?';
      params.push(estado);
    }

    const [rows] = await executor.query(
      `${PEDIDO_SELECT}
       ${whereClause}
       ORDER BY p.fecha_orden DESC, p.id_pedido DESC`,
      params
    );
    return rows;
  },

  async findDetallesByPedidoId(idPedido, executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         d.id_detalle,
         d.id_pedido,
         d.sku_producto,
         d.variante,
         d.cantidad,
         d.precio_unitario,
         d.subtotal,
         pr.nombre_producto,
         pr.slug AS producto_slug,
         pr.imagen AS producto_imagen
       FROM detalle_pedido d
       INNER JOIN producto pr ON pr.sku_producto = d.sku_producto
       WHERE d.id_pedido = ?
       ORDER BY d.id_detalle ASC`,
      [idPedido]
    );
    return rows;
  },

  async findDetallesByPedidoIds(pedidoIds, executor = pool) {
    if (!Array.isArray(pedidoIds) || pedidoIds.length === 0) {
      return [];
    }
    const placeholders = pedidoIds.map(() => '?').join(', ');
    const [rows] = await executor.query(
      `SELECT
         d.id_detalle,
         d.id_pedido,
         d.sku_producto,
         d.variante,
         d.cantidad,
         d.precio_unitario,
         d.subtotal,
         pr.nombre_producto,
         pr.slug AS producto_slug,
         pr.imagen AS producto_imagen
       FROM detalle_pedido d
       INNER JOIN producto pr ON pr.sku_producto = d.sku_producto
       WHERE d.id_pedido IN (${placeholders})
       ORDER BY d.id_pedido DESC, d.id_detalle ASC`,
      pedidoIds
    );
    return rows;
  },

  async updateEstado(idPedido, estado, executor = pool) {
    const [result] = await executor.query(
      `UPDATE pedido
       SET estado = ?
       WHERE id_pedido = ?`,
      [estado, idPedido]
    );
    return result.affectedRows;
  },
};

module.exports = pedidoModel;
