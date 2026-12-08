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
  activo,
  motivo_suspension,
  suspendido_en,
  intentos_fallidos_login,
  bloqueado_hasta,
  CASE
    WHEN bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()
    THEN TIMESTAMPDIFF(SECOND, NOW(), bloqueado_hasta)
    ELSE 0
  END AS bloqueo_segundos_restantes,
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

  async findAuthStatusById(idCliente, executor = pool) {
    const [rows] = await executor.query(
      `SELECT id_cliente, correo, rol, activo, motivo_suspension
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
         activo,
         descuento_bienvenida_usado,
         acepta_novedades
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, FALSE, ?)`,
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

  async syncPrimaryAddressText(idCliente, direccionTexto, executor = pool) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET direccion = ?
       WHERE id_cliente = ?`,
      [direccionTexto ?? null, idCliente]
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

  async recordFailedLoginAttempt(
    idCliente,
    { maxAttempts = 5, lockMinutes = 15 } = {},
    executor = pool
  ) {
    // Nota MySQL: UPDATE evalúa las asignaciones SET de izquierda a derecha,
    // por lo que la segunda asignación ya lee el nuevo valor de `intentos_fallidos_login`.
    await executor.query(
      `UPDATE cliente
       SET intentos_fallidos_login = CASE
             WHEN bloqueado_hasta IS NOT NULL AND bloqueado_hasta <= NOW() THEN 1
             ELSE intentos_fallidos_login + 1
           END,
           bloqueado_hasta = CASE
             WHEN intentos_fallidos_login >= ?
             THEN DATE_ADD(NOW(), INTERVAL ? MINUTE)
             ELSE NULL
           END
       WHERE id_cliente = ?`,
      [maxAttempts, lockMinutes, idCliente]
    );

    const [rows] = await executor.query(
      `SELECT
         intentos_fallidos_login,
         bloqueado_hasta,
         CASE
           WHEN bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()
           THEN TIMESTAMPDIFF(SECOND, NOW(), bloqueado_hasta)
           ELSE 0
         END AS bloqueo_segundos_restantes
       FROM cliente
       WHERE id_cliente = ?
       LIMIT 1`,
      [idCliente]
    );

    const updated = rows[0] || {
      intentos_fallidos_login: 1,
      bloqueado_hasta: null,
      bloqueo_segundos_restantes: 0,
    };

    return {
      intentos: Number(updated.intentos_fallidos_login || 0),
      bloqueado_hasta: updated.bloqueado_hasta ?? null,
      segundos_restantes: Number(updated.bloqueo_segundos_restantes || 0),
      locked: Number(updated.bloqueo_segundos_restantes || 0) > 0,
    };
  },

  async resetLoginAttempts(idCliente, executor = pool) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET intentos_fallidos_login = 0,
           bloqueado_hasta = NULL
       WHERE id_cliente = ?`,
      [idCliente]
    );
    return result.affectedRows;
  },

  async countActiveAdminsExcluding(idClienteExcluded, executor = pool) {
    const [rows] = await executor.query(
      `SELECT COUNT(*) AS total
       FROM cliente
       WHERE rol = 'admin'
         AND activo = TRUE
         AND id_cliente <> ?`,
      [idClienteExcluded]
    );
    return Number(rows[0]?.total || 0);
  },

  async updateAccountStatus(
    idCliente,
    { activo, motivo_suspension = null },
    executor = pool
  ) {
    if (activo) {
      const [result] = await executor.query(
        `UPDATE cliente
         SET activo = TRUE,
             motivo_suspension = NULL,
             suspendido_en = NULL
         WHERE id_cliente = ?`,
        [idCliente]
      );
      return result.affectedRows;
    }

    const [result] = await executor.query(
      `UPDATE cliente
       SET activo = FALSE,
           motivo_suspension = ?,
           suspendido_en = NOW()
       WHERE id_cliente = ?`,
      [motivo_suspension, idCliente]
    );
    return result.affectedRows;
  },

  async updateRole(idCliente, nuevoRol, executor = pool) {
    const [result] = await executor.query(
      `UPDATE cliente
       SET rol = ?
       WHERE id_cliente = ?`,
      [nuevoRol, idCliente]
    );
    return result.affectedRows;
  },
};

module.exports = clienteModel;
