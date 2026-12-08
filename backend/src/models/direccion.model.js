const { pool } = require('../config/db');

const DIRECCION_COLUMNS = `
  id_direccion,
  id_cliente,
  etiqueta,
  alias,
  nombre_destinatario,
  telefono_contacto,
  departamento,
  ciudad,
  direccion_linea,
  referencia,
  es_principal,
  fecha_creacion,
  fecha_actualizacion
`;

const direccionModel = {
  async findAllByClienteId(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${DIRECCION_COLUMNS}
       FROM direccion_cliente
       WHERE id_cliente = ?
       ORDER BY es_principal DESC, id_direccion ASC`,
      [idCliente]
    );
    return rows;
  },

  async findByIdAndCliente(idDireccion, idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${DIRECCION_COLUMNS}
       FROM direccion_cliente
       WHERE id_direccion = ?
         AND id_cliente = ?
       LIMIT 1`,
      [idDireccion, idCliente]
    );
    return rows[0] || null;
  },

  async findByIdAndClienteForUpdate(idDireccion, idCliente, executor) {
    const [rows] = await executor.query(
      `SELECT ${DIRECCION_COLUMNS}
       FROM direccion_cliente
       WHERE id_direccion = ?
         AND id_cliente = ?
       FOR UPDATE`,
      [idDireccion, idCliente]
    );
    return rows[0] || null;
  },

  async findPrincipalByCliente(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${DIRECCION_COLUMNS}
       FROM direccion_cliente
       WHERE id_cliente = ?
       ORDER BY es_principal DESC, id_direccion ASC
       LIMIT 1`,
      [idCliente]
    );
    return rows[0] || null;
  },

  async countByCliente(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT COUNT(*) AS total
       FROM direccion_cliente
       WHERE id_cliente = ?`,
      [idCliente]
    );
    return Number(rows[0]?.total || 0);
  },

  async clearPrincipalForCliente(idCliente, executor) {
    const [result] = await executor.query(
      `UPDATE direccion_cliente
       SET es_principal = FALSE
       WHERE id_cliente = ?`,
      [idCliente]
    );
    return result.affectedRows;
  },

  async setPrincipal(idDireccion, idCliente, executor) {
    const [result] = await executor.query(
      `UPDATE direccion_cliente
       SET es_principal = TRUE
       WHERE id_direccion = ?
         AND id_cliente = ?`,
      [idDireccion, idCliente]
    );
    return result.affectedRows;
  },

  async create(
    {
      id_cliente,
      etiqueta = 'Casa',
      alias = null,
      nombre_destinatario,
      telefono_contacto,
      departamento,
      ciudad,
      direccion_linea,
      referencia = null,
      es_principal = false,
    },
    executor = pool
  ) {
    const [result] = await executor.query(
      `INSERT INTO direccion_cliente (
         id_cliente,
         etiqueta,
         alias,
         nombre_destinatario,
         telefono_contacto,
         departamento,
         ciudad,
         direccion_linea,
         referencia,
         es_principal
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_cliente,
        etiqueta,
        alias ?? null,
        nombre_destinatario,
        telefono_contacto,
        departamento,
        ciudad,
        direccion_linea,
        referencia ?? null,
        es_principal ? 1 : 0,
      ]
    );
    return result.insertId;
  },

  async update(
    idDireccion,
    idCliente,
    {
      etiqueta,
      alias,
      nombre_destinatario,
      telefono_contacto,
      departamento,
      ciudad,
      direccion_linea,
      referencia,
      es_principal,
    },
    executor = pool
  ) {
    const [result] = await executor.query(
      `UPDATE direccion_cliente
       SET etiqueta = ?,
           alias = ?,
           nombre_destinatario = ?,
           telefono_contacto = ?,
           departamento = ?,
           ciudad = ?,
           direccion_linea = ?,
           referencia = ?,
           es_principal = ?
       WHERE id_direccion = ?
         AND id_cliente = ?`,
      [
        etiqueta,
        alias ?? null,
        nombre_destinatario,
        telefono_contacto,
        departamento,
        ciudad,
        direccion_linea,
        referencia ?? null,
        es_principal ? 1 : 0,
        idDireccion,
        idCliente,
      ]
    );
    return result.affectedRows;
  },

  async remove(idDireccion, idCliente, executor = pool) {
    const [result] = await executor.query(
      `DELETE FROM direccion_cliente
       WHERE id_direccion = ?
         AND id_cliente = ?`,
      [idDireccion, idCliente]
    );
    return result.affectedRows;
  },
};

module.exports = direccionModel;
