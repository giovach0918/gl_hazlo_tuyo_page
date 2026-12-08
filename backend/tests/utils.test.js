const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const { SALT_ROUNDS, hashPassword, comparePassword } = require('../src/utils/password.util');
const { signToken, verifyToken } = require('../src/utils/jwt.util');
const { generateCodigoGuia } = require('../src/utils/guia.util');
const { sendSuccess, sendError } = require('../src/utils/apiResponse');

function createMockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Módulo Utils Backend (password, jwt, guia, apiResponse)', () => {
  it('verifica que env se cargue en modo test aislado', () => {
    assert.equal(env.nodeEnv, 'test');
    assert.equal(env.isTest, true);
    assert.equal(env.isProduction, false);
    assert.ok(env.jwt.secret.length >= 32);
  });

  it('hashPassword genera hash bcrypt con cost >= 10 y comparePassword valida correctamente', async () => {
    assert.ok(SALT_ROUNDS >= 10);
    const hash = await hashPassword('ClaveSegura2026!');
    assert.match(hash, /^\$2[ab]\$10\$/);
    assert.notEqual(hash, 'ClaveSegura2026!');

    assert.equal(await comparePassword('ClaveSegura2026!', hash), true);
    assert.equal(await comparePassword('OtraClave123', hash), false);
    assert.equal(await comparePassword('', hash), false);
    assert.equal(await comparePassword('ClaveSegura2026!', ''), false);
  });

  it('signToken y verifyToken firman, decodifican y rechazan tokens alterados o vencidos', () => {
    const token = signToken({
      id_cliente: 11,
      correo: 'cliente@glhazlotuyo.com',
      rol: 'cliente',
      password_hash: 'no_debe_incluirse',
    });

    const decoded = verifyToken(token);
    assert.equal(decoded.id_cliente, 11);
    assert.equal(decoded.correo, 'cliente@glhazlotuyo.com');
    assert.equal(decoded.rol, 'cliente');
    assert.equal(decoded.password_hash, undefined);

    const expiredToken = jwt.sign(
      { id_cliente: 11, correo: 'cliente@glhazlotuyo.com', rol: 'cliente' },
      env.jwt.secret,
      { expiresIn: -10 }
    );
    assert.throws(() => verifyToken(expiredToken), { name: 'TokenExpiredError' });

    const forgedToken = jwt.sign(
      { id_cliente: 1, correo: 'admin@glhazlotuyo.com', rol: 'admin' },
      'clave_atacante_invalida'
    );
    assert.throws(() => verifyToken(forgedToken), { name: 'JsonWebTokenError' });
  });

  it('generateCodigoGuia respeta el formato GL-XXXXXX sin caracteres ambiguos (0, O, 1, I)', () => {
    const seen = new Set();
    for (let i = 0; i < 50; i += 1) {
      const guia = generateCodigoGuia();
      assert.match(guia, /^GL-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      assert.doesNotMatch(guia.slice(3), /[0O1I]/);
      seen.add(guia);
    }
    assert.ok(seen.size > 45);
  });

  it('sendSuccess y sendError respetan el contrato JSON uniforme { ok, message, data/errors }', () => {
    const resOk = createMockRes();
    sendSuccess(resOk, { statusCode: 201, message: 'Creado', data: { id: 7 } });
    assert.equal(resOk.statusCode, 201);
    assert.deepEqual(resOk.body, { ok: true, message: 'Creado', data: { id: 7 } });

    const resErr = createMockRes();
    sendError(resErr, { statusCode: 422, message: 'Inválido', errors: 'Campo requerido' });
    assert.equal(resErr.statusCode, 422);
    assert.deepEqual(resErr.body, {
      ok: false,
      message: 'Inválido',
      errors: ['Campo requerido'],
    });
  });
});
