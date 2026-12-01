const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * Genera el hash seguro de una contraseña usando bcryptjs (salt rounds >= 10).
 * @param {string} plainPassword
 * @returns {Promise<string>}
 */
async function hashPassword(plainPassword) {
  return bcrypt.hash(String(plainPassword), SALT_ROUNDS);
}

/**
 * Compara una contraseña en texto plano contra su hash bcrypt almacenado.
 * @param {string} plainPassword
 * @param {string} passwordHash
 * @returns {Promise<boolean>}
 */
async function comparePassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    return false;
  }
  return bcrypt.compare(String(plainPassword), String(passwordHash));
}

module.exports = {
  SALT_ROUNDS,
  hashPassword,
  comparePassword,
};
