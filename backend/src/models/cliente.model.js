const { pool } = require('../config/db');

const PUBLIC_CLIENT_COLUMNS = `
  id_cliente,
  documento,
  nombres,
  apellidos,
  telefono,
  correo,
  direccion,
  rol,
  descuento_bienvenida_usado,
  acepta_novedades,
  fecha_registro
`;

const clienteModel = {
  async findAll(executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}
       FROM cliente
       ORDER BY fecha_registro DESC, id_cliente DESC`
    );
    return rows;
  },

  async findById(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}
       FROM cliente
       WHERE id_cliente = ?
       LIMIT 1`,
      [idCliente]
    );
    return rows[0] || null;
  },

  async findByIdForUpdate(idCliente, executor) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}
       FROM cliente
       WHERE id_cliente = ?
       FOR UPDATE`,
      [idCliente]
    );
    return rows[0] || null;
  },

  async findByCorreo(correo, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}
       FROM cliente
       WHERE correo = ?
       LIMIT 1`,
      [correo]
    );
    return rows[0] || null;
  },

  async findByDocumento(documento, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}
       FROM cliente
       WHERE documento = ?
       LIMIT 1`,
      [documento]
    );
    return rows[0] || null;
  },

  async findByCorreoWithPassword(correo, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}, password_hash
       FROM cliente
       WHERE correo = ?
       LIMIT 1`,
      [correo]
    );
    return rows[0] || null;
  },

  async findByIdWithPassword(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${PUBLIC_CLIENT_COLUMNS}, password_hash
       FROM cliente
       WHERE id_cliente = ?
       LIMIT 1`,
      [idCliente]
    );
    return rows[0] || null;
  },

  async create(
    {
      documento,
      nombres,
      apellidos,
      telefono,
      correo,
      direccion,
      password_hash,
      rol = 'cliente',
      acepta_novedades = true,
    },
    executor = pool
  ) {
    const [result] = await executor.query(
      `INSERT INTO cliente (
         documento,
         nombres,
         apellidos,
         telefono,
         correo,
         direccion,
         password_hash,
         rol,
         descuento_bienvenida_usado,
         acepta_novedades
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, FALSE, ?)`,
      [
        documento,
        nombres,
        apellidos,
        telefono ?? null,
        correo,
        direccion ?? null,
        password_hash,
        rol,
        acepta_novedades ? 1 : 0,
      ]
    );
    return result.insertId;
  },

  async updateProfile(
    idCliente,
    { nombres, apellidos, telefono, direccion, acepta_novedades },
    executor = pool
  ) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET nombres = ?,
           apellidos = ?,
           telefono = ?,
           direccion = ?,
           acepta_novedades = ?
       WHERE id_cliente = ?`,
      [nombres, apellidos, telefono ?? null, direccion ?? null, acepta_novedades ? 1 : 0, idCliente]
    );
    return result.affectedRows;
  },

  async updatePasswordHash(idCliente, passwordHash, executor = pool) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET password_hash = ?
       WHERE id_cliente = ?`,
      [passwordHash, idCliente]
    );
    return result.affectedRows;
  },

  async markWelcomeDiscountUsed(idCliente, executor) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET descuento_bienvenida_usado = TRUE
       WHERE id_cliente = ?`,
      [idCliente]
    );
    return result.affectedRows;
  },
};

module.exports = clienteModel;
