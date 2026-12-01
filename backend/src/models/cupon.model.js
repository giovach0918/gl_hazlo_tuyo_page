const { pool } = require('../config/db');

const CUPON_COLUMNS = `
  id_cupon,
  codigo,
  descripcion,
  porcentaje_descuento,
  monto_minimo,
  solo_registrados,
  activo,
  usos_maximos,
  usos_actuales,
  fecha_inicio,
  fecha_fin,
  fecha_creacion
`;

const cuponModel = {
  async findAll(executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${CUPON_COLUMNS}
       FROM cupon
       ORDER BY fecha_creacion DESC, id_cupon DESC`
    );
    return rows;
  },

  async findById(idCupon, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${CUPON_COLUMNS}
       FROM cupon
       WHERE id_cupon = ?
       LIMIT 1`,
      [idCupon]
    );
    return rows[0] || null;
  },

  async findByCodigo(codigo, executor = pool) {
    const [rows] = await executor.query(
      `SELECT ${CUPON_COLUMNS}
       FROM cupon
       WHERE codigo = ?
       LIMIT 1`,
      [codigo]
    );
    return rows[0] || null;
  },

  async findByCodigoForUpdate(codigo, executor) {
    const [rows] = await executor.query(
      `SELECT ${CUPON_COLUMNS}
       FROM cupon
       WHERE codigo = ?
       FOR UPDATE`,
      [codigo]
    );
    return rows[0] || null;
  },

  async create(
    {
      codigo,
      descripcion,
      porcentaje_descuento,
      monto_minimo = 0,
      solo_registrados = false,
      activo = true,
      usos_maximos = null,
      fecha_inicio = null,
      fecha_fin = null,
    },
    executor = pool
  ) {
    const [result] = await executor.query(
      `INSERT INTO cupon (
         codigo,
         descripcion,
         porcentaje_descuento,
         monto_minimo,
         solo_registrados,
         activo,
         usos_maximos,
         fecha_inicio,
         fecha_fin
       ) VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP), ?)`,
      [
        codigo,
        descripcion ?? null,
        porcentaje_descuento,
        monto_minimo,
        solo_registrados ? 1 : 0,
        activo ? 1 : 0,
        usos_maximos ?? null,
        fecha_inicio ?? null,
        fecha_fin ?? null,
      ]
    );
    return result.insertId;
  },

  async update(
    idCupon,
    {
      codigo,
      descripcion,
      porcentaje_descuento,
      monto_minimo,
      solo_registrados,
      activo,
      usos_maximos,
      fecha_inicio,
      fecha_fin,
    },
    executor = pool
  ) {
    const [result] = await executor.query(
      `UPDATE cupon
       SET codigo = ?,
           descripcion = ?,
           porcentaje_descuento = ?,
           monto_minimo = ?,
           solo_registrados = ?,
           activo = ?,
           usos_maximos = ?,
           fecha_inicio = ?,
           fecha_fin = ?
       WHERE id_cupon = ?`,
      [
        codigo,
        descripcion ?? null,
        porcentaje_descuento,
        monto_minimo,
        solo_registrados ? 1 : 0,
        activo ? 1 : 0,
        usos_maximos ?? null,
        fecha_inicio,
        fecha_fin ?? null,
        idCupon,
      ]
    );
    return result.affectedRows;
  },

  async incrementUsos(idCupon, executor) {
    const [result] = await executor.query(
      `UPDATE cupon
       SET usos_actuales = usos_actuales + 1
       WHERE id_cupon = ?`,
      [idCupon]
    );
    return result.affectedRows;
  },

  async remove(idCupon, executor = pool) {
    const [result] = await executor.query(
      `DELETE FROM cupon WHERE id_cupon = ?`,
      [idCupon]
    );
    return result.affectedRows;
  },
};

module.exports = cuponModel;
