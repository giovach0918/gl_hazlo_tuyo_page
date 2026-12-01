const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Firma un token JWT con el payload de identidad del usuario.
 * @param {{ id_cliente: number, correo: string, rol: string }} payload
 * @returns {string}
 */
function signToken(payload) {
  return jwt.sign(
    {
      id_cliente: payload.id_cliente,
      correo: payload.correo,
      rol: payload.rol,
    },
    env.jwt.secret,
    {
      expiresIn: env.jwt.expiresIn,
    }
  );
}

/**
 * Verifica y decodifica un token JWT.
 * @param {string} token
 * @returns {object}
 */
function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

module.exports = {
  signToken,
  verifyToken,
};
