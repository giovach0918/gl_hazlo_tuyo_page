const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  decimalNumbers: true,
  // Requerido por MySQL 8.4 (caching_sha2_password) en conexiones TCP locales sin SSL
  allowPublicKeyRetrieval: true,
  // Convierte columnas BOOLEAN (TINYINT(1)) de 0/1 a true/false reales de JS
  typeCast(field, next) {
    if (field.type === 'TINY' && field.length === 1) {
      const val = field.string();
      return val === null ? null : val === '1';
    }
    return next();
  },
});

/**
 * Verifica la conectividad con MySQL ejecutando una consulta ligera.
 */
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
};
