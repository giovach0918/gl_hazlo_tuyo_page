const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const EventEmitter = require('node:events');

const env = require('../src/config/env');
const clienteModel = require('../src/models/cliente.model');
const { signToken } = require('../src/utils/jwt.util');
const authMiddleware = require('../src/middlewares/auth.middleware');
const optionalAuthMiddleware = require('../src/middlewares/optionalAuth.middleware');
const requireRole = require('../src/middlewares/role.middleware');
const { createRateLimiter, resetAllRateLimiters } = require('../src/middlewares/rateLimit.middleware');
const { AppError, notFoundHandler, errorHandler } = require('../src/middlewares/error.middleware');

function createMockRes() {
  const emitter = new EventEmitter();
  return Object.assign(emitter, {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  });
}

describe('Módulo Middlewares de Seguridad Backend', () => {
  it('authMiddleware rechaza peticiones sin token o con formato inválido (401)', async () => {
    let capturedErr = null;
    await authMiddleware({ headers: {} }, {}, (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 401);

    let malformedErr = null;
    await authMiddleware({ headers: { authorization: 'Token abc123' } }, {}, (err) => {
      malformedErr = err;
    });
    assert.equal(malformedErr.statusCode, 401);
  });

  it('authMiddleware hidrata el rol vigente desde MySQL y bloquea al instante cuentas suspendidas (403)', async (t) => {
    const validToken = signToken({
      id_cliente: 22,
      correo: 'operador@glhazlotuyo.com',
      rol: 'cliente', // Rol viejo en JWT; en BD ya fue promovido a despachador
    });

    t.mock.method(clienteModel, 'findAuthStatusById', async () => ({
      id_cliente: 22,
      correo: 'operador@glhazlotuyo.com',
      rol: 'despachador',
      activo: 1,
      motivo_suspension: null,
    }));

    const reqActive = { headers: { authorization: `Bearer ${validToken}` } };
    let errActive = null;
    await authMiddleware(reqActive, {}, (err) => {
      errActive = err;
    });
    assert.equal(errActive, undefined);
    assert.deepEqual(reqActive.user, {
      id_cliente: 22,
      correo: 'operador@glhazlotuyo.com',
      rol: 'despachador',
      activo: true,
    });

    // Ahora simulamos que el admin acaba de suspender la cuenta en MySQL
    t.mock.method(clienteModel, 'findAuthStatusById', async () => ({
      id_cliente: 22,
      correo: 'operador@glhazlotuyo.com',
      rol: 'despachador',
      activo: 0,
      motivo_suspension: 'Auditoría de seguridad',
    }));

    const reqSuspended = { headers: { authorization: `Bearer ${validToken}` } };
    let errSuspended = null;
    await authMiddleware(reqSuspended, {}, (err) => {
      errSuspended = err;
    });
    assert.ok(errSuspended instanceof AppError);
    assert.equal(errSuspended.statusCode, 403);
    assert.match(errSuspended.message, /suspendida.*Auditoría de seguridad/i);
  });

  it('optionalAuthMiddleware permite compra como invitado (req.user = null) y rechaza JWT suspendido', async (t) => {
    const reqGuest = { headers: {} };
    let errGuest = null;
    await optionalAuthMiddleware(reqGuest, {}, (err) => {
      errGuest = err;
    });
    assert.equal(errGuest, undefined);
    assert.equal(reqGuest.user, null);

    const token = signToken({ id_cliente: 9, correo: 'susp@gl.com', rol: 'cliente' });
    t.mock.method(clienteModel, 'findAuthStatusById', async () => ({
      id_cliente: 9,
      correo: 'susp@gl.com',
      rol: 'cliente',
      activo: 0,
      motivo_suspension: null,
    }));

    let errSusp = null;
    await optionalAuthMiddleware({ headers: { authorization: `Bearer ${token}` } }, {}, (err) => {
      errSusp = err;
    });
    assert.equal(errSusp.statusCode, 403);
  });

  it('requireRole autoriza múltiples roles (admin, despachador) y bloquea cliente normal con 403', () => {
    const guard = requireRole('admin', 'despachador');

    let errDisp = null;
    guard({ user: { id_cliente: 15, rol: 'despachador' } }, {}, (err) => {
      errDisp = err;
    });
    assert.equal(errDisp, undefined);

    let errClient = null;
    guard({ user: { id_cliente: 11, rol: 'cliente' } }, {}, (err) => {
      errClient = err;
    });
    assert.equal(errClient.statusCode, 403);
  });

  it('createRateLimiter bloquea con 429 + Retry-After al superar el umbral y reembolsa éxitos si skipSuccessfulRequests=true', () => {
    const limiter = createRateLimiter({
      windowMs: 60000,
      maxRequests: 2,
      keyPrefix: 'unit-test-login',
      skipSuccessfulRequests: true,
    });

    const req = { headers: { 'x-forwarded-for': '203.0.113.50' } };

    // Petición exitosa (200) -> no debe consumir cuota tras evento 'finish'
    const resOk = createMockRes();
    resOk.statusCode = 200;
    let err0 = null;
    limiter(req, resOk, (e) => {
      err0 = e;
    });
    resOk.emit('finish');
    assert.equal(err0, undefined);

    // 2 fallos consecutivos (401)
    for (let i = 0; i < 2; i += 1) {
      const resFail = createMockRes();
      resFail.statusCode = 401;
      let errFail = null;
      limiter(req, resFail, (e) => {
        errFail = e;
      });
      resFail.emit('finish');
      assert.equal(errFail, undefined);
    }

    // 3.er intento -> bloqueado con 429 y Retry-After
    const resBlocked = createMockRes();
    let errBlocked = null;
    limiter(req, resBlocked, (e) => {
      errBlocked = e;
    });
    assert.ok(errBlocked instanceof AppError);
    assert.equal(errBlocked.statusCode, 429);
    assert.ok(Number(resBlocked.headers['retry-after']) >= 1);

    resetAllRateLimiters();
  });

  it('errorHandler traduce TokenExpiredError (401), ER_DUP_ENTRY (409) y oculta detalles internos en producción', () => {
    const resExpired = createMockRes();
    errorHandler({ name: 'TokenExpiredError', message: 'jwt expired' }, {}, resExpired, () => {});
    assert.equal(resExpired.statusCode, 401);
    assert.equal(resExpired.body.ok, false);

    const resDup = createMockRes();
    errorHandler({ code: 'ER_DUP_ENTRY', sqlMessage: 'SELECT * secret' }, {}, resDup, () => {});
    assert.equal(resDup.statusCode, 409);
    assert.doesNotMatch(JSON.stringify(resDup.body), /SELECT \*/);

    let err404 = null;
    notFoundHandler({ method: 'GET', originalUrl: '/api/inexistente' }, {}, (e) => {
      err404 = e;
    });
    assert.equal(err404.statusCode, 404);

    // Simular NODE_ENV=production para comprobar que errores 500 jamás exponen SQL ni mensajes crudos
    const prevProd = env.isProduction;
    env.isProduction = true;
    try {
      const res500 = createMockRes();
      errorHandler(new Error('SQL syntax near password_hash'), {}, res500, () => {});
      assert.equal(res500.statusCode, 500);
      assert.deepEqual(res500.body.errors, []);
      assert.doesNotMatch(JSON.stringify(res500.body), /password_hash/);
    } finally {
      env.isProduction = prevProd;
    }
  });
});
