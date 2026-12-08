const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const clienteModel = require('../src/models/cliente.model');
const direccionModel = require('../src/models/direccion.model');
const { hashPassword } = require('../src/utils/password.util');
const authService = require('../src/services/auth.service');
const clienteService = require('../src/services/cliente.service');

describe('Módulos auth.service y cliente.service (Seguridad, Lockout, Suspensión y Roles)', () => {
  it('authService.register ignora cualquier rol malicioso del body, fuerza rol="cliente" y crea dirección Casa principal', async (t) => {
    let insertedRole = null;
    let createdAddress = null;

    t.mock.method(clienteModel, 'findByCorreo', async () => null);
    t.mock.method(clienteModel, 'findByDocumento', async () => null);
    t.mock.method(clienteModel, 'create', async (data) => {
      insertedRole = data.rol;
      return 77;
    });
    t.mock.method(direccionModel, 'create', async (addrData) => {
      createdAddress = addrData;
      return 501;
    });
    t.mock.method(clienteModel, 'findById', async () => ({
      id_cliente: 77,
      documento: '1030405060',
      nombres: 'Camila',
      apellidos: 'Rojas',
      telefono: '3101112233',
      correo: 'camila@ejemplo.com',
      direccion: 'Calle 85 # 15-20, Bogotá',
      rol: 'cliente',
      activo: 1,
      descuento_bienvenida_usado: 0,
      acepta_novedades: 1,
    }));

    const res = await authService.register({
      documento: '1030405060',
      nombres: 'Camila',
      apellidos: 'Rojas',
      telefono: '3101112233',
      correo: 'Camila@Ejemplo.com',
      direccion: 'Calle 85 # 15-20, Bogotá',
      password: 'PasswordSegura2026!',
      rol: 'admin', // Intento de escalamiento de privilegios
    });

    assert.equal(insertedRole, 'cliente');
    assert.equal(res.cliente.rol, 'cliente');
    assert.equal(res.cliente.descuento_bienvenida_disponible, true);
    assert.equal(res.cliente.password_hash, undefined);
    assert.equal(createdAddress.etiqueta, 'Casa');
    assert.equal(createdAddress.es_principal, true);
    assert.ok(res.token);
  });

  it('authService.login bloquea con 429 al alcanzar el 5.º intento fallido y rechaza cuentas ya bloqueadas', async (t) => {
    const validHash = await hashPassword('ClaveCorrecta2026!');

    // Caso A: cuenta ya dentro de ventana de bloqueo temporal
    t.mock.method(clienteModel, 'findByCorreoWithPassword', async () => ({
      id_cliente: 11,
      correo: 'usuario@gl.com',
      password_hash: validHash,
      activo: 1,
      bloqueo_segundos_restantes: 600,
    }));

    await assert.rejects(
      () => authService.login({ correo: 'usuario@gl.com', password: 'ClaveCorrecta2026!' }),
      (err) => err.statusCode === 429 && /bloqueada temporalmente/i.test(err.message)
    );

    // Caso B: 5.º intento fallido dispara bloqueo de 15 minutos
    t.mock.method(clienteModel, 'findByCorreoWithPassword', async () => ({
      id_cliente: 11,
      correo: 'usuario@gl.com',
      password_hash: validHash,
      activo: 1,
      bloqueo_segundos_restantes: 0,
    }));
    t.mock.method(clienteModel, 'recordFailedLoginAttempt', async () => ({
      intentos: 5,
      locked: true,
      segundos_restantes: 900,
    }));

    await assert.rejects(
      () => authService.login({ correo: 'usuario@gl.com', password: 'ClaveErronea' }),
      (err) => err.statusCode === 429 && /5\/5/.test(err.message)
    );
  });

  it('authService.login rechaza cuentas suspendidas con 403 y reinicia contador tras login válido', async (t) => {
    const validHash = await hashPassword('ClaveCorrecta2026!');

    t.mock.method(clienteModel, 'findByCorreoWithPassword', async () => ({
      id_cliente: 19,
      correo: 'suspendido@gl.com',
      password_hash: validHash,
      activo: 0,
      motivo_suspension: 'Solicitud del titular',
      bloqueo_segundos_restantes: 0,
    }));

    await assert.rejects(
      () => authService.login({ correo: 'suspendido@gl.com', password: 'ClaveCorrecta2026!' }),
      (err) => err.statusCode === 403 && /Solicitud del titular/.test(err.message)
    );

    let resetCalled = false;
    const activeRow = {
      id_cliente: 20,
      documento: '10101010',
      nombres: 'Mateo',
      apellidos: 'Gómez',
      correo: 'mateo@gl.com',
      password_hash: validHash,
      rol: 'cliente',
      activo: 1,
      intentos_fallidos_login: 3,
      bloqueo_segundos_restantes: 0,
      descuento_bienvenida_usado: 0,
      acepta_novedades: 1,
    };
    t.mock.method(clienteModel, 'findByCorreoWithPassword', async () => activeRow);
    t.mock.method(clienteModel, 'resetLoginAttempts', async () => {
      resetCalled = true;
      return 1;
    });
    t.mock.method(clienteModel, 'findById', async () => ({
      ...activeRow,
      intentos_fallidos_login: 0,
    }));

    const okLogin = await authService.login({
      correo: 'mateo@gl.com',
      password: 'ClaveCorrecta2026!',
    });
    assert.equal(resetCalled, true);
    assert.ok(okLogin.token);
  });

  it('clienteService protege contra auto-suspensión y contra eliminación del último admin activo', async (t) => {
    t.mock.method(clienteModel, 'findById', async (id) => ({
      id_cliente: Number(id),
      correo: 'admin@glhazlotuyo.com',
      rol: 'admin',
      activo: 1,
    }));
    t.mock.method(clienteModel, 'countActiveAdminsExcluding', async () => 0);

    // 1. Admin intenta suspenderse a sí mismo
    await assert.rejects(
      () =>
        clienteService.updateAccountStatus(
          1,
          { activo: false, motivo_suspension: 'Error' },
          { id_cliente: 1, rol: 'admin' }
        ),
      (err) => err.statusCode === 409
    );

    // 2. Otro admin intenta degradar al único admin activo restante
    await assert.rejects(
      () =>
        clienteService.updateRole(2, { rol: 'despachador' }, { id_cliente: 1, rol: 'admin' }),
      (err) => err.statusCode === 409
    );
  });
});
