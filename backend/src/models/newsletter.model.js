const { pool } = require('../config/db');

const newsletterModel = {
  async findAll(executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         id_suscriptor,
         correo,
         activo,
         fecha_suscripcion
       FROM suscriptor_newsletter
       ORDER BY fecha_suscripcion DESC, id_suscriptor DESC`
    );
    return rows;
  },

  async findByCorreo(correo, executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         id_suscriptor,
         correo,
         activo,
         fecha_suscripcion
       FROM suscriptor_newsletter
       WHERE correo = ?
       LIMIT 1`,
      [correo]
    );
    return rows[0] || null;
  },

  async create(correo, executor = pool) {
    const [result] = await executor.query(
      `INSERT INTO suscriptor_newsletter (correo, activo)
       VALUES (?, TRUE)`,
      [correo]
    );
    return result.insertId;
  },

  async updateActivoByCorreo(correo, activo, executor = pool) {
    const [result] = await executor.query(
      `UPDATE suscriptor_newsletter
       SET activo = ?
       WHERE correo = ?`,
      [activo ? 1 : 0, correo]
    );
    return result.affectedRows;
  },
};

module.exports = newsletterModel;
