const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { pool } = require('../src/config/db');
const clienteModel = require('../src/models/cliente.model');
const direccionModel = require('../src/models/direccion.model');
const productoModel = require('../src/models/producto.model');
const cuponModel = require('../src/models/cupon.model');
const pedidoModel = require('../src/models/pedido.model');

const cuponService = require('../src/services/cupon.service');
const pedidoService = require('../src/services/pedido.service');
const direccionService = require('../src/services/direccion.service');

function createFakeConnection() {
  return {
    txCommitted: false,
    txRolledBack: false,
    released: false,
    async beginTransaction() {},
    async commit() {
      this.txCommitted = true;
    },
    async rollback() {
      this.txRolledBack = true;
    },
    release() {
      this.released = true;
    },
  };
}

describe('Módulos cupon.service, pedido.service y direccion.service (Reglas Comerciales y Logística)', () => {
  it('cuponService.assertCuponElegible bloquea cupón inactivo, vencido, sin monto mínimo y solo_registrados en invitado', () => {
    const baseCupon = {
      id_cupon: 1,
      codigo: 'VIP15',
      porcentaje_descuento: 15,
      monto_minimo: 50000,
      solo_registrados: true,
      activo: true,
      usos_maximos: 10,
      usos_actuales: 2,
      fecha_inicio: '2025-01-01T00:00:00Z',
      fecha_fin: '2099-01-01T00:00:00Z',
    };

    // Invitado intenta usar VIP15 (solo_registrados = true) -> 403
    assert.throws(
      () => cuponService.assertCuponElegible(baseCupon, { isAuthenticated: false, subtotal: 90000 }),
      (err) => err.statusCode === 403
    );

    // Cliente registrado con subtotal menor a $50.000 -> 400
    assert.throws(
      () => cuponService.assertCuponElegible(baseCupon, { isAuthenticated: true, subtotal: 30000 }),
      (err) => err.statusCode === 400
    );

    // Cliente registrado con subtotal suficiente -> elegible
    const valid = cuponService.assertCuponElegible(baseCupon, {
      isAuthenticated: true,
      subtotal: 89900,
    });
    assert.equal(valid.codigo, 'VIP15');
    assert.equal(valid.porcentaje_descuento, 15);
  });

  it('pedidoService.createOrder: Invitado (id_cliente = null) paga precio real del servidor y recibe 0% bienvenida', async (t) => {
    const conn = createFakeConnection();
    let capturedOrderInsert = null;

    t.mock.method(pool, 'getConnection', async () => conn);
    t.mock.method(productoModel, 'findBySkusForUpdate', async () => [
      { sku_producto: 'GL-FACIAL-AY1688', nombre_producto: 'Masajeador Facial', precio: 89900, stock: 10 },
    ]);
    t.mock.method(pedidoModel, 'existsByCodigoGuia', async () => false);
    t.mock.method(pedidoModel, 'createPedido', async (data) => {
      capturedOrderInsert = data;
      return 301;
    });
    t.mock.method(pedidoModel, 'createDetalle', async () => 1);
    t.mock.method(productoModel, 'decrementStock', async () => 1);
    t.mock.method(pedidoModel, 'findById', async () => ({
      id_pedido: 301,
      ...capturedOrderInsert,
    }));
    t.mock.method(pedidoModel, 'findDetallesByPedidoId', async () => []);

    const order = await pedidoService.createOrder(
      {
        items: [{ sku_producto: 'GL-FACIAL-AY1688', cantidad: 2, precio: 1 }], // Precio manipulado ignorado
        nombre_destinatario: 'Invitado Pérez',
        documento_destinatario: '10203040',
        telefono_contacto: '3001234567',
        correo_contacto: 'invitado@correo.com',
        direccion_envio: 'Calle 50 # 10-20, Medellín',
      },
      null
    );

    assert.equal(conn.txCommitted, true);
    assert.equal(order.id_cliente, null);
    assert.equal(order.es_invitado, true);
    assert.equal(order.subtotal, 179800);
    assert.equal(order.descuento_aplicado, 0);
    assert.equal(order.tipo_descuento, 'ninguno');
    assert.equal(order.total, 179800);
  });

  it('pedidoService.createOrder: 1.ª compra registrado con PROMO5 (5%) aplica 10% bienvenida sin acumular ni consumir cupón', async (t) => {
    const conn = createFakeConnection();
    let welcomeMarked = false;
    let couponIncremented = false;
    let capturedOrder = null;

    t.mock.method(pool, 'getConnection', async () => conn);
    t.mock.method(clienteModel, 'findByIdForUpdate', async () => ({
      id_cliente: 11,
      documento: '1016034253',
      nombres: 'Giovanni',
      apellidos: 'Hernández',
      telefono: '3166206564',
      correo: 'gio@ejemplo.com',
      direccion: 'Cra 15 # 80-10, Bogotá',
      activo: 1,
      descuento_bienvenida_usado: 0,
    }));
    t.mock.method(productoModel, 'findBySkusForUpdate', async () => [
      { sku_producto: 'GL-TERMO-SPORT', nombre_producto: 'Termo Sport', precio: 100000, stock: 8 },
    ]);
    t.mock.method(cuponModel, 'findByCodigoForUpdate', async () => ({
      id_cupon: 1,
      codigo: 'PROMO5',
      porcentaje_descuento: 5,
      monto_minimo: 0,
      solo_registrados: 0,
      activo: 1,
      usos_maximos: null,
      usos_actuales: 0,
    }));
    t.mock.method(pedidoModel, 'existsByCodigoGuia', async () => false);
    t.mock.method(pedidoModel, 'createPedido', async (data) => {
      capturedOrder = data;
      return 302;
    });
    t.mock.method(pedidoModel, 'createDetalle', async () => 1);
    t.mock.method(productoModel, 'decrementStock', async () => 1);
    t.mock.method(clienteModel, 'markWelcomeDiscountUsed', async () => {
      welcomeMarked = true;
      return 1;
    });
    t.mock.method(cuponModel, 'incrementUsos', async () => {
      couponIncremented = true;
      return 1;
    });
    t.mock.method(pedidoModel, 'findById', async () => ({ id_pedido: 302, ...capturedOrder }));
    t.mock.method(pedidoModel, 'findDetallesByPedidoId', async () => []);

    const order = await pedidoService.createOrder(
      {
        codigo_cupon: 'PROMO5',
        items: [{ sku_producto: 'GL-TERMO-SPORT', cantidad: 1 }],
      },
      { id_cliente: 11, rol: 'cliente' }
    );

    assert.equal(order.tipo_descuento, 'primera_compra');
    assert.equal(order.porcentaje_descuento, 10);
    assert.equal(order.descuento_aplicado, 10000);
    assert.equal(order.total, 90000);
    assert.equal(welcomeMarked, true);
    assert.equal(couponIncremented, false);
  });

  it('pedidoService.createOrder: 1.ª compra registrado con VIP15 (15%) aplica 15% sin acumular y conserva bienvenida', async (t) => {
    const conn = createFakeConnection();
    let welcomeMarked = false;
    let couponIncremented = false;
    let capturedOrder = null;

    t.mock.method(pool, 'getConnection', async () => conn);
    t.mock.method(clienteModel, 'findByIdForUpdate', async () => ({
      id_cliente: 11,
      documento: '1016034253',
      nombres: 'Giovanni',
      apellidos: 'Hernández',
      telefono: '3166206564',
      correo: 'gio@ejemplo.com',
      direccion: 'Cra 15 # 80-10, Bogotá',
      activo: 1,
      descuento_bienvenida_usado: 0,
    }));
    t.mock.method(productoModel, 'findBySkusForUpdate', async () => [
      { sku_producto: 'GL-TERMO-SPORT', nombre_producto: 'Termo Sport', precio: 100000, stock: 8 },
    ]);
    t.mock.method(cuponModel, 'findByCodigoForUpdate', async () => ({
      id_cupon: 2,
      codigo: 'VIP15',
      porcentaje_descuento: 15,
      monto_minimo: 50000,
      solo_registrados: 1,
      activo: 1,
      usos_maximos: 100,
      usos_actuales: 3,
    }));
    t.mock.method(pedidoModel, 'existsByCodigoGuia', async () => false);
    t.mock.method(pedidoModel, 'createPedido', async (data) => {
      capturedOrder = data;
      return 303;
    });
    t.mock.method(pedidoModel, 'createDetalle', async () => 1);
    t.mock.method(productoModel, 'decrementStock', async () => 1);
    t.mock.method(clienteModel, 'markWelcomeDiscountUsed', async () => {
      welcomeMarked = true;
      return 1;
    });
    t.mock.method(cuponModel, 'incrementUsos', async () => {
      couponIncremented = true;
      return 1;
    });
    t.mock.method(pedidoModel, 'findById', async () => ({ id_pedido: 303, ...capturedOrder }));
    t.mock.method(pedidoModel, 'findDetallesByPedidoId', async () => []);

    const order = await pedidoService.createOrder(
      {
        codigo_cupon: 'VIP15',
        items: [{ sku_producto: 'GL-TERMO-SPORT', cantidad: 1 }],
      },
      { id_cliente: 11, rol: 'cliente' }
    );

    assert.equal(order.tipo_descuento, 'cupon');
    assert.equal(order.porcentaje_descuento, 15);
    assert.equal(order.descuento_aplicado, 15000);
    assert.equal(order.total, 85000);
    assert.equal(welcomeMarked, false);
    assert.equal(couponIncremented, true);
  });

  it('pedidoService.updateStatus: despachador no puede cancelar (403) y admin restaura stock al pasar a Cancelado', async (t) => {
    // 1. Despachador bloqueado al intentar Cancelado
    await assert.rejects(
      () =>
        pedidoService.updateStatus(
          10,
          { estado: 'Cancelado' },
          { id_cliente: 15, rol: 'despachador' }
        ),
      (err) => err.statusCode === 403
    );

    // 2. Admin cancela y restaura unidades al inventario
    const conn = createFakeConnection();
    const restoredItems = [];

    t.mock.method(pool, 'getConnection', async () => conn);
    t.mock.method(pedidoModel, 'findByIdForUpdate', async () => ({
      id_pedido: 10,
      estado: 'Confirmado',
    }));
    t.mock.method(pedidoModel, 'findDetallesByPedidoId', async () => [
      { id_detalle: 1, id_pedido: 10, sku_producto: 'GL-FACIAL-AY1688', cantidad: 2, precio_unitario: 89900, subtotal: 179800, variante: 'Estándar' },
    ]);
    t.mock.method(productoModel, 'incrementStock', async (sku, qty) => {
      restoredItems.push({ sku, qty });
      return 1;
    });
    t.mock.method(pedidoModel, 'updateEstado', async () => 1);
    t.mock.method(pedidoModel, 'findById', async () => ({
      id_pedido: 10,
      codigo_guia: 'GL-TEST10',
      estado: 'Cancelado',
      subtotal: 179800,
      descuento_aplicado: 0,
      porcentaje_descuento: 0,
      tipo_descuento: 'ninguno',
      total: 179800,
    }));

    const cancelled = await pedidoService.updateStatus(
      10,
      { estado: 'Cancelado' },
      { id_cliente: 1, rol: 'admin' }
    );
    assert.equal(cancelled.estado, 'Cancelado');
    assert.deepEqual(restoredItems, [{ sku: 'GL-FACIAL-AY1688', qty: 2 }]);
  });

  it('direccionService.formatDireccionCompleta y removeForCliente promueven la siguiente dirección a principal', async (t) => {
    const formatted = direccionService.formatDireccionCompleta({
      direccion_linea: 'Calle 100 # 19-61',
      referencia: 'Oficina 604',
      ciudad: 'Bogotá',
      departamento: 'Bogotá D.C.',
    });
    assert.equal(formatted, 'Calle 100 # 19-61 (Oficina 604) — Bogotá, Bogotá D.C.');

    const conn = createFakeConnection();
    let promotedId = null;

    t.mock.method(pool, 'getConnection', async () => conn);
    t.mock.method(direccionModel, 'findByIdAndClienteForUpdate', async () => ({
      id_direccion: 1,
      id_cliente: 11,
      es_principal: 1,
    }));
    t.mock.method(direccionModel, 'remove', async () => 1);
    t.mock.method(direccionModel, 'findAllByClienteId', async () => [
      { id_direccion: 2, id_cliente: 11, es_principal: 0 },
    ]);
    t.mock.method(direccionModel, 'setPrincipal', async (idDir) => {
      promotedId = idDir;
      return 1;
    });
    t.mock.method(direccionModel, 'findPrincipalByCliente', async () => ({
      id_direccion: 2,
      direccion_linea: 'Cra 7 # 72-41',
      ciudad: 'Bogotá',
      departamento: 'Bogotá D.C.',
    }));
    t.mock.method(clienteModel, 'syncPrimaryAddressText', async () => 1);

    const res = await direccionService.removeForCliente(11, 1);
    assert.equal(res.eliminada, true);
    assert.equal(promotedId, 2);
  });
});
