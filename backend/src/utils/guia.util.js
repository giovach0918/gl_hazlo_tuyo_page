const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Genera un código de guía único con formato GL-XXXXXX (alfanumérico sin caracteres ambiguos).
 * @returns {string}
 */
function generateCodigoGuia() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `GL-${suffix}`;
}

module.exports = {
  generateCodigoGuia,
};
