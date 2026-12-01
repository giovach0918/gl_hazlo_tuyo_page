const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const missingVars = requiredVars.filter((key) => !process.env[key] || String(process.env[key]).trim() === '');

if (missingVars.length > 0) {
  throw new Error(
    `Faltan variables de entorno obligatorias en backend/.env: ${missingVars.join(', ')}`
  );
}

if (isProduction && String(process.env.JWT_SECRET).length < 32) {
  throw new Error('En producción JWT_SECRET debe tener al menos 32 caracteres.');
}

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: NODE_ENV,
  isProduction,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  corsOrigins,
};

module.exports = env;
