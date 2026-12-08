// Configuración determinista de entorno para pruebas unitarias aisladas (`npm test`)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'gl_hazlo_tuyo_unit_test_jwt_secret_min_32_chars!';
process.env.JWT_EXPIRES_IN = '1h';
process.env.LOGIN_MAX_ATTEMPTS = '5';
process.env.LOGIN_LOCKOUT_MINUTES = '15';
process.env.AUTH_RATE_LIMIT_MAX = '10';
process.env.AUTH_RATE_LIMIT_WINDOW_MS = '900000';
