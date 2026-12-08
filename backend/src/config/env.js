const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const NODE_ENV = process.env.NODE_ENV || 'development';
const isTest = NODE_ENV === 'test';
const isProduction = NODE_ENV === 'production';

// Selección determinista de archivo .env según ambiente:
// - En `test`: prioriza `backend/.env.test` si existe (sin contaminarse con secretos de prod/dev).
// - En `development` / `production`: carga `backend/.env`.
const testEnvPath = path.resolve(__dirname, '../../.env.test');
const defaultEnvPath = path.resolve(__dirname, '../../.env');

if (isTest) {
  if (fs.existsSync(testEnvPath)) {
    dotenv.config({ path: testEnvPath });
  }
} else {
  dotenv.config({ path: defaultEnvPath });
}

// Defaults seguros exclusivos para ejecución aislada de pruebas unitarias (`NODE_ENV=test`)
const TEST_DEFAULTS = {
  DB_HOST: 'localhost',
  DB_USER: 'gl_test_runner',
  DB_NAME: 'gl_hazlo_tuyo_test',
  JWT_SECRET: 'gl_hazlo_tuyo_unit_test_jwt_secret_min_32_chars!',
};

function resolveVar(key) {
  const raw = process.env[key];
  if (raw !== undefined && String(raw).trim() !== '') {
    return String(raw).trim();
  }
  if (isTest && Object.prototype.hasOwnProperty.call(TEST_DEFAULTS, key)) {
    return TEST_DEFAULTS[key];
  }
  return '';
}

const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const missingVars = requiredVars.filter((key) => resolveVar(key) === '');

if (missingVars.length > 0) {
  throw new Error(
    `Faltan variables de entorno obligatorias en backend/.env: ${missingVars.join(', ')}`
  );
}

const resolvedJwtSecret = resolveVar('JWT_SECRET');

if (isProduction && resolvedJwtSecret.length < 32) {
  throw new Error('En producción JWT_SECRET debe tener al menos 32 caracteres.');
}

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function parsePositiveInt(rawValue, fallback) {
  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const env = {
  port: parsePositiveInt(process.env.PORT, 3000),
  nodeEnv: NODE_ENV,
  isTest,
  isProduction,
  db: {
    host: resolveVar('DB_HOST'),
    port: parsePositiveInt(process.env.DB_PORT, 3306),
    user: resolveVar('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    database: resolveVar('DB_NAME'),
  },
  jwt: {
    secret: resolvedJwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  security: {
    loginMaxAttempts: parsePositiveInt(process.env.LOGIN_MAX_ATTEMPTS, 5),
    loginLockoutMinutes: parsePositiveInt(process.env.LOGIN_LOCKOUT_MINUTES, 15),
    authRateLimitWindowMs: parsePositiveInt(
      process.env.AUTH_RATE_LIMIT_WINDOW_MS,
      15 * 60 * 1000
    ),
    authRateLimitMax: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  },
  corsOrigins,
};

module.exports = env;
