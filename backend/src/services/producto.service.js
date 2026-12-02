const productoModel = require('../models/producto.model');
const categoriaModel = require('../models/categoria.model');
const { AppError } = require('../middlewares/error.middleware');

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseVariantes(raw) {
  if (Array.isArray(raw)) {
    return raw.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v).trim()).filter(Boolean);
      }
    } catch {
      return [];
    }
  }
  return [];
}

function serializeProducto(row) {
  if (!row) return null;
  return {
    sku_producto: row.sku_producto,
    nombre_producto: row.nombre_producto,
    slug: row.slug,
    descripcion: row.descripcion ?? null,
    precio: Number(row.precio),
    precio_anterior:
      row.precio_anterior !== null && row.precio_anterior !== undefined
        ? Number(row.precio_anterior)
        : null,
    imagen: row.imagen ?? null,
    destacado: Boolean(row.destacado),
    variantes: parseVariantes(row.variantes),
    stock: Number(row.stock),
    id_categoria: Number(row.id_categoria),
    categoria_nombre: row.categoria_nombre ?? null,
    categoria_slug: row.categoria_slug ?? null,
  };
}

function parseOptionalBoolean(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return undefined;
}

const productoService = {
  serializeProducto,
  parseVariantes,

  async listAll(query = {}) {
    const filters = {};

    const categoriaParam = query.categoria || query.category;
    if (categoriaParam !== undefined && String(categoriaParam).trim() !== '') {
      const rawCat = String(categoriaParam).trim();
      if (/^\d+$/.test(rawCat)) {
        filters.categoriaId = Number(rawCat);
      } else {
        filters.categoriaSlug = rawCat.toLowerCase();
      }
    }

    const destacadoParam = parseOptionalBoolean(
      query.destacado !== undefined ? query.destacado : query.featured
    );
    if (typeof destacadoParam === 'boolean') {
      filters.destacado = destacadoParam;
    }

    const busquedaParam = query.busqueda || query.search;
    if (busquedaParam !== undefined && String(busquedaParam).trim() !== '') {
      filters.busqueda = String(busquedaParam).trim();
    }

    const rows = await productoModel.findAll(filters);
    return rows.map(serializeProducto);
  },

  async getBySku(skuParam) {
    const sku = String(skuParam || '').trim().toUpperCase();
    if (!sku) {
      throw new AppError('El SKU del producto es obligatorio.', 400);
    }

    const row = await productoModel.findBySku(sku);
    if (!row) {
      throw new AppError(`Producto con SKU "${sku}" no encontrado.`, 404);
    }

    return serializeProducto(row);
  },

  async getBySlug(slugParam) {
    const slug = String(slugParam || '').trim().toLowerCase();
    if (!slug) {
      throw new AppError('El slug del producto es obligatorio.', 400);
    }

    const row = await productoModel.findBySlug(slug);
    if (!row) {
      throw new AppError(`Producto con slug "${slug}" no encontrado.`, 404);
    }

    return serializeProducto(row);
  },

  async getByIdentifier(identificador) {
    const raw = String(identificador || '').trim();
    if (!raw) {
      throw new AppError('Identificador de producto requerido.', 400);
    }

    let row = await productoModel.findBySku(raw.toUpperCase());
    if (!row) {
      row = await productoModel.findBySlug(raw.toLowerCase());
    }
    if (!row) {
      row = await productoModel.findBySku(raw);
    }

    if (!row) {
      throw new AppError('Producto no encontrado.', 404);
    }

    return serializeProducto(row);
  },

  async create(payload = {}) {
    const sku_producto = String(payload.sku_producto || '').trim().toUpperCase();
    const nombre_producto = String(payload.nombre_producto || '').trim();
    const slug = String(payload.slug || '').trim().toLowerCase();
    const descripcion =
      payload.descripcion !== undefined && payload.descripcion !== null
        ? String(payload.descripcion).trim() || null
        : null;
    const precio = Number(payload.precio);
    const precio_anterior =
      payload.precio_anterior !== undefined &&
      payload.precio_anterior !== null &&
      payload.precio_anterior !== ''
        ? Number(payload.precio_anterior)
        : null;
    const imagen =
      payload.imagen !== undefined && payload.imagen !== null
        ? String(payload.imagen).trim() || null
        : null;
    const destacado = Boolean(payload.destacado);
    const variantes =
      payload.variantes !== undefined && payload.variantes !== null
        ? parseVariantes(payload.variantes)
        : ['Estándar'];
    const stock = payload.stock !== undefined ? Number(payload.stock) : 0;
    const id_categoria = Number(payload.id_categoria);

    const errors = [];
    if (!sku_producto || sku_producto.length < 2 || sku_producto.length > 50) {
      errors.push('El sku_producto es obligatorio (2 a 50 caracteres).');
    }
    if (!nombre_producto || nombre_producto.length < 2 || nombre_producto.length > 150) {
      errors.push('El nombre_producto es obligatorio (2 a 150 caracteres).');
    }
    if (!slug || !SLUG_REGEX.test(slug) || slug.length > 150) {
      errors.push('El slug es obligatorio y debe usar minúsculas y guiones.');
    }
    if (!Number.isFinite(precio) || precio < 0) {
      errors.push('El precio debe ser un número mayor o igual a 0.');
    }
    if (precio_anterior !== null && (!Number.isFinite(precio_anterior) || precio_anterior < 0)) {
      errors.push('El precio_anterior debe ser nulo o un número mayor o igual a 0.');
    }
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push('El stock debe ser un número entero mayor o igual a 0.');
    }
    if (!Number.isInteger(id_categoria) || id_categoria <= 0) {
      errors.push('El id_categoria debe ser un entero positivo.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de producto inválidos.', 400, errors);
    }

    const [catExists, dupSku, dupSlug] = await Promise.all([
      categoriaModel.findById(id_categoria),
      productoModel.findBySku(sku_producto),
      productoModel.findBySlug(slug),
    ]);

    if (!catExists) {
      throw new AppError('La categoría especificada no existe.', 404);
    }
    if (dupSku) {
      throw new AppError(`Ya existe un producto con el SKU ${sku_producto}.`, 409);
    }
    if (dupSlug) {
      throw new AppError(`Ya existe un producto con el slug ${slug}.`, 409);
    }

    await productoModel.create({
      sku_producto,
      nombre_producto,
      slug,
      descripcion,
      precio,
      precio_anterior,
      imagen,
      destacado,
      variantes,
      stock,
      id_categoria,
    });

    const created = await productoModel.findBySku(sku_producto);
    return serializeProducto(created);
  },

  async update(skuParam, payload = {}) {
    const sku = String(skuParam || '').trim().toUpperCase();
    const current = await productoModel.findBySku(sku);
    if (!current) {
      throw new AppError('Producto no encontrado.', 404);
    }

    const nombre_producto =
      payload.nombre_producto !== undefined
        ? String(payload.nombre_producto).trim()
        : current.nombre_producto;
    const slug =
      payload.slug !== undefined ? String(payload.slug).trim().toLowerCase() : current.slug;
    const descripcion =
      payload.descripcion !== undefined
        ? payload.descripcion === null
          ? null
          : String(payload.descripcion).trim() || null
        : current.descripcion;
    const precio = payload.precio !== undefined ? Number(payload.precio) : Number(current.precio);
    const precio_anterior =
      payload.precio_anterior !== undefined
        ? payload.precio_anterior === null || payload.precio_anterior === ''
          ? null
          : Number(payload.precio_anterior)
        : current.precio_anterior !== null
        ? Number(current.precio_anterior)
        : null;
    const imagen =
      payload.imagen !== undefined
        ? payload.imagen === null
          ? null
          : String(payload.imagen).trim() || null
        : current.imagen;
    const destacado =
      payload.destacado !== undefined ? Boolean(payload.destacado) : Boolean(current.destacado);
    const variantes =
      payload.variantes !== undefined
        ? parseVariantes(payload.variantes)
        : parseVariantes(current.variantes);
    const stock = payload.stock !== undefined ? Number(payload.stock) : Number(current.stock);
    const id_categoria =
      payload.id_categoria !== undefined
        ? Number(payload.id_categoria)
        : Number(current.id_categoria);

    const errors = [];
    if (!nombre_producto || nombre_producto.length < 2 || nombre_producto.length > 150) {
      errors.push('El nombre_producto debe tener entre 2 y 150 caracteres.');
    }
    if (!slug || !SLUG_REGEX.test(slug) || slug.length > 150) {
      errors.push('El slug es inválido.');
    }
    if (!Number.isFinite(precio) || precio < 0) {
      errors.push('El precio debe ser un número mayor o igual a 0.');
    }
    if (precio_anterior !== null && (!Number.isFinite(precio_anterior) || precio_anterior < 0)) {
      errors.push('El precio_anterior debe ser nulo o mayor o igual a 0.');
    }
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push('El stock debe ser un entero mayor o igual a 0.');
    }
    if (!Number.isInteger(id_categoria) || id_categoria <= 0) {
      errors.push('El id_categoria debe ser un entero positivo.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de actualización de producto inválidos.', 400, errors);
    }

    if (id_categoria !== Number(current.id_categoria)) {
      const catExists = await categoriaModel.findById(id_categoria);
      if (!catExists) {
        throw new AppError('La categoría especificada no existe.', 404);
      }
    }

    if (slug !== current.slug) {
      const dupSlug = await productoModel.findBySlug(slug);
      if (dupSlug && dupSlug.sku_producto !== current.sku_producto) {
        throw new AppError(`Ya existe otro producto con el slug ${slug}.`, 409);
      }
    }

    await productoModel.updateBySku(current.sku_producto, {
      nombre_producto,
      slug,
      descripcion,
      precio,
      precio_anterior,
      imagen,
      destacado,
      variantes,
      stock,
      id_categoria,
    });

    const updated = await productoModel.findBySku(current.sku_producto);
    return serializeProducto(updated);
  },

  async remove(skuParam) {
    const sku = String(skuParam || '').trim().toUpperCase();
    const current = await productoModel.findBySku(sku);
    if (!current) {
      throw new AppError('Producto no encontrado.', 404);
    }

    await productoModel.removeBySku(current.sku_producto);
    return { sku_producto: current.sku_producto, eliminado: true };
  },
};

module.exports = productoService;
