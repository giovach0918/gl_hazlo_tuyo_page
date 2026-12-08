const { pool } = require('../config/db');
const clienteModel = require('../models/cliente.model');
const direccionModel = require('../models/direccion.model');
const { AppError } = require('../middlewares/error.middleware');

const ETIQUETAS_PERMITIDAS = ['Casa', 'Oficina', 'Otro'];
const MAX_DIRECCIONES_POR_CLIENTE = 10;

/**
 * Construye el texto completo legible de una dirección para snapshots de envío y sincronización.
 * @param {Object} row
 * @returns {string}
 */
function formatDireccionCompleta(row) {
  if (!row) return '';
  const linea = String(row.direccion_linea || '').trim();
  const ref = row.referencia ? String(row.referencia).trim() : '';
  const ciudad = String(row.ciudad || '').trim();
  const depto = String(row.departamento || '').trim();

  const base = ref ? `${linea} (${ref})` : linea;

  if (!ciudad || (ciudad === 'Principal' && depto === 'Colombia')) {
    return base.slice(0, 400);
  }

  const ubicacion = depto && depto.toLowerCase() !== ciudad.toLowerCase()
    ? `${ciudad}, ${depto}`
    : ciudad;

  return `${base} — ${ubicacion}`.slice(0, 400);
}

/**
 * Serializa una fila de `direccion_cliente` normalizando tipos.
 * @param {Object} row
 * @returns {Object|null}
 */
function serializeDireccion(row) {
  if (!row) return null;
  return {
    id_direccion: Number(row.id_direccion),
    id_cliente: Number(row.id_cliente),
    etiqueta: row.etiqueta,
    alias: row.alias ?? null,
    nombre_destinatario: row.nombre_destinatario,
    telefono_contacto: row.telefono_contacto,
    departamento: row.departamento,
    ciudad: row.ciudad,
    direccion_linea: row.direccion_linea,
    referencia: row.referencia ?? null,
    es_principal: Boolean(row.es_principal),
    direccion_formateada: formatDireccionCompleta(row),
    fecha_creacion: row.fecha_creacion,
    fecha_actualizacion: row.fecha_actualizacion,
  };
}

/**
 * Valida y normaliza el payload de creación/edición de una dirección.
 */
function validateDireccionPayload(payload = {}, fallbackCliente = null, existingRow = null) {
  const errors = [];

  const rawEtiqueta =
    payload.etiqueta !== undefined
      ? String(payload.etiqueta).trim()
      : existingRow?.etiqueta || 'Casa';
  const etiqueta =
    ETIQUETAS_PERMITIDAS.find((e) => e.toLowerCase() === rawEtiqueta.toLowerCase()) || rawEtiqueta;

  const alias =
    payload.alias !== undefined
      ? payload.alias === null
        ? null
        : String(payload.alias).trim() || null
      : existingRow?.alias ?? null;

  const defaultNombre = fallbackCliente
    ? `${fallbackCliente.nombres || ''} ${fallbackCliente.apellidos || ''}`.trim()
    : '';

  const nombre_destinatario = String(
    payload.nombre_destinatario !== undefined
      ? payload.nombre_destinatario
      : existingRow?.nombre_destinatario ?? defaultNombre
  ).trim();

  const telefono_contacto = String(
    payload.telefono_contacto !== undefined
      ? payload.telefono_contacto
      : existingRow?.telefono_contacto ?? fallbackCliente?.telefono ?? ''
  ).trim();

  const departamento = String(
    payload.departamento !== undefined
      ? payload.departamento
      : existingRow?.departamento ?? ''
  ).trim();

  const ciudad = String(
    payload.ciudad !== undefined ? payload.ciudad : existingRow?.ciudad ?? ''
  ).trim();

  const direccion_linea = String(
    payload.direccion_linea !== undefined
      ? payload.direccion_linea
      : existingRow?.direccion_linea ?? ''
  ).trim();

  const referencia =
    payload.referencia !== undefined
      ? payload.referencia === null
        ? null
        : String(payload.referencia).trim() || null
      : existingRow?.referencia ?? null;

  const es_principal =
    payload.es_principal !== undefined
      ? Boolean(payload.es_principal)
      : Boolean(existingRow?.es_principal);

  if (!ETIQUETAS_PERMITIDAS.includes(etiqueta)) {
    errors.push(`La etiqueta debe ser una de: ${ETIQUETAS_PERMITIDAS.join(', ')}.`);
  }
  if (alias && alias.length > 60) {
    errors.push('El alias opcional no puede superar los 60 caracteres.');
  }
  if (!nombre_destinatario || nombre_destinatario.length < 3 || nombre_destinatario.length > 150) {
    errors.push('El nombre del destinatario es obligatorio (3 a 150 caracteres).');
  }
  if (!telefono_contacto || telefono_contacto.length < 7 || telefono_contacto.length > 20) {
    errors.push('El teléfono de contacto es obligatorio (7 a 20 caracteres).');
  }
  if (!departamento || departamento.length < 2 || departamento.length > 80) {
    errors.push('El departamento es obligatorio (2 a 80 caracteres).');
  }
  if (!ciudad || ciudad.length < 2 || ciudad.length > 80) {
    errors.push('La ciudad o municipio es obligatoria (2 a 80 caracteres).');
  }
  if (!direccion_linea || direccion_linea.length < 5 || direccion_linea.length > 200) {
    errors.push('La dirección exacta es obligatoria (5 a 200 caracteres).');
  }
  if (referencia && referencia.length > 150) {
    errors.push('La referencia o complemento no puede superar los 150 caracteres.');
  }

  if (errors.length > 0) {
    throw new AppError('Datos de dirección inválidos.', 400, errors);
  }

  return {
    etiqueta,
    alias,
    nombre_destinatario,
    telefono_contacto,
    departamento,
    ciudad,
    direccion_linea,
    referencia,
    es_principal,
  };
}

/**
 * Sincroniza `cliente.direccion` (VARCHAR 255) con la dirección principal actual.
 */
async function syncClientePrimaryColumn(idCliente, connection) {
  const principal = await direccionModel.findPrincipalByCliente(idCliente, connection);
  const formatted = principal ? formatDireccionCompleta(principal).slice(0, 255) : null;
  await clienteModel.syncPrimaryAddressText(idCliente, formatted, connection);
}

const direccionService = {
  ETIQUETAS_PERMITIDAS,
  MAX_DIRECCIONES_POR_CLIENTE,
  formatDireccionCompleta,
  serializeDireccion,

  async listByCliente(idCliente) {
    const rows = await direccionModel.findAllByClienteId(idCliente);
    return rows.map(serializeDireccion);
  },

  async createForCliente(idCliente, payload = {}) {
    const connection = await pool.getConnection();
    let txStarted = false;

    try {
      await connection.beginTransaction();
      txStarted = true;

      const cliente = await clienteModel.findByIdForUpdate(idCliente, connection);
      if (!cliente) {
        throw new AppError('Cliente no encontrado.', 404);
      }

      const currentCount = await direccionModel.countByCliente(idCliente, connection);
      if (currentCount >= MAX_DIRECCIONES_POR_CLIENTE) {
        throw new AppError(
          `Has alcanzado el límite máximo de ${MAX_DIRECCIONES_POR_CLIENTE} direcciones guardadas.`,
          409
        );
      }

      const normalized = validateDireccionPayload(payload, cliente, null);
      const shouldBePrincipal = currentCount === 0 || normalized.es_principal;

      if (shouldBePrincipal) {
        await direccionModel.clearPrincipalForCliente(idCliente, connection);
      }

      const insertId = await direccionModel.create(
        {
          id_cliente: idCliente,
          ...normalized,
          es_principal: shouldBePrincipal,
        },
        connection
      );

      await syncClientePrimaryColumn(idCliente, connection);
      const created = await direccionModel.findByIdAndCliente(insertId, idCliente, connection);

      await connection.commit();
      txStarted = false;

      return serializeDireccion(created);
    } catch (err) {
      if (txStarted) await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async updateForCliente(idCliente, idDireccionRaw, payload = {}) {
    const idDireccion = Number(idDireccionRaw);
    if (!Number.isInteger(idDireccion) || idDireccion <= 0) {
      throw new AppError('ID de dirección inválido.', 400);
    }

    const connection = await pool.getConnection();
    let txStarted = false;

    try {
      await connection.beginTransaction();
      txStarted = true;

      const cliente = await clienteModel.findByIdForUpdate(idCliente, connection);
      if (!cliente) {
        throw new AppError('Cliente no encontrado.', 404);
      }

      const existing = await direccionModel.findByIdAndClienteForUpdate(
        idDireccion,
        idCliente,
        connection
      );
      if (!existing) {
        throw new AppError('Dirección no encontrada en tu libreta.', 404);
      }

      const normalized = validateDireccionPayload(payload, cliente, existing);

      // Si ya era la única dirección principal, evitar dejar la cuenta sin dirección principal
      let finalPrincipal = normalized.es_principal;
      if (Boolean(existing.es_principal) && !finalPrincipal) {
        const allDirs = await direccionModel.findAllByClienteId(idCliente, connection);
        const otherDirs = allDirs.filter((d) => Number(d.id_direccion) !== idDireccion);
        if (otherDirs.length === 0) {
          finalPrincipal = true;
        } else {
          await direccionModel.setPrincipal(Number(otherDirs[0].id_direccion), idCliente, connection);
        }
      } else if (finalPrincipal) {
        await direccionModel.clearPrincipalForCliente(idCliente, connection);
      }

      await direccionModel.update(
        idDireccion,
        idCliente,
        {
          ...normalized,
          es_principal: finalPrincipal,
        },
        connection
      );

      await syncClientePrimaryColumn(idCliente, connection);
      const updated = await direccionModel.findByIdAndCliente(idDireccion, idCliente, connection);

      await connection.commit();
      txStarted = false;

      return serializeDireccion(updated);
    } catch (err) {
      if (txStarted) await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async setPrincipalForCliente(idCliente, idDireccionRaw) {
    const idDireccion = Number(idDireccionRaw);
    if (!Number.isInteger(idDireccion) || idDireccion <= 0) {
      throw new AppError('ID de dirección inválido.', 400);
    }

    const connection = await pool.getConnection();
    let txStarted = false;

    try {
      await connection.beginTransaction();
      txStarted = true;

      const existing = await direccionModel.findByIdAndClienteForUpdate(
        idDireccion,
        idCliente,
        connection
      );
      if (!existing) {
        throw new AppError('Dirección no encontrada en tu libreta.', 404);
      }

      await direccionModel.clearPrincipalForCliente(idCliente, connection);
      await direccionModel.setPrincipal(idDireccion, idCliente, connection);
      await syncClientePrimaryColumn(idCliente, connection);

      const updated = await direccionModel.findByIdAndCliente(idDireccion, idCliente, connection);

      await connection.commit();
      txStarted = false;

      return serializeDireccion(updated);
    } catch (err) {
      if (txStarted) await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async removeForCliente(idCliente, idDireccionRaw) {
    const idDireccion = Number(idDireccionRaw);
    if (!Number.isInteger(idDireccion) || idDireccion <= 0) {
      throw new AppError('ID de dirección inválido.', 400);
    }

    const connection = await pool.getConnection();
    let txStarted = false;

    try {
      await connection.beginTransaction();
      txStarted = true;

      const existing = await direccionModel.findByIdAndClienteForUpdate(
        idDireccion,
        idCliente,
        connection
      );
      if (!existing) {
        throw new AppError('Dirección no encontrada en tu libreta.', 404);
      }

      const wasPrincipal = Boolean(existing.es_principal);
      await direccionModel.remove(idDireccion, idCliente, connection);

      if (wasPrincipal) {
        const remaining = await direccionModel.findAllByClienteId(idCliente, connection);
        if (remaining.length > 0) {
          await direccionModel.setPrincipal(Number(remaining[0].id_direccion), idCliente, connection);
        }
      }

      await syncClientePrimaryColumn(idCliente, connection);

      await connection.commit();
      txStarted = false;

      return { id_direccion: idDireccion, eliminada: true };
    } catch (err) {
      if (txStarted) await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },
};

module.exports = direccionService;
