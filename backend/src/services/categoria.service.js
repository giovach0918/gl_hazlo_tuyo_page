const categoriaModel = require('../models/categoria.model');
const { AppError } = require('../middlewares/error.middleware');

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function serializeCategoria(row) {
  if (!row) return null;
  return {
    id_categoria: Number(row.id_categoria),
    nombre_categoria: row.nombre_categoria,
    slug: row.slug,
    descripcion: row.descripcion ?? null,
    imagen: row.imagen ?? null,
    total_productos: row.total_productos !== undefined ? Number(row.total_productos) : 0,
  };
}

function normalizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const categoriaService = {
  async listAll() {
    const rows = await categoriaModel.findAll();
    return rows.map(serializeCategoria);
  },

  async getByIdentifier(identificador) {
    const raw = String(identificador || '').trim();
    if (!raw) {
      throw new AppError('Identificador de categoría requerido.', 400);
    }

    let row = null;
    if (/^\d+$/.test(raw)) {
      row = await categoriaModel.findById(Number(raw));
    }
    if (!row) {
      row = await categoriaModel.findBySlug(raw.toLowerCase());
    }

    if (!row) {
      throw new AppError('Categoría no encontrada.', 404);
    }
    return serializeCategoria(row);
  },

  async create(payload = {}) {
    const nombre_categoria = String(payload.nombre_categoria || '').trim();
    const slug = payload.slug ? normalizeSlug(payload.slug) : normalizeSlug(nombre_categoria);
    const descripcion = payload.descripcion !== undefined && payload.descripcion !== null ? String(payload.descripcion).trim() || null : null;
    const imagen = payload.imagen !== undefined && payload.imagen !== null ? String(payload.imagen).trim() || null : null;

    const errors = [];
    if (!nombre_categoria || nombre_categoria.length < 2 || nombre_categoria.length > 100) {
      errors.push('El nombre de la categoría debe tener entre 2 y 100 caracteres.');
    }
    if (!slug || !SLUG_REGEX.test(slug) || slug.length > 100) {
      errors.push('El slug debe ser alfanumérico en minúsculas separado por guiones.');
    }
    if (imagen && imagen.length > 255) {
      errors.push('La URL de imagen no puede exceder los 255 caracteres.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de categoría inválidos.', 400, errors);
    }

    const [byNombre, bySlug] = await Promise.all([
      categoriaModel.findByNombre(nombre_categoria),
      categoriaModel.findBySlug(slug),
    ]);
    if (byNombre) {
      throw new AppError('Ya existe una categoría con ese nombre.', 409);
    }
    if (bySlug) {
      throw new AppError('Ya existe una categoría con ese slug.', 409);
    }

    const idCategoria = await categoriaModel.create({
      nombre_categoria,
      slug,
      descripcion,
      imagen,
    });

    const created = await categoriaModel.findById(idCategoria);
    return serializeCategoria(created);
  },

  async update(idCategoria, payload = {}) {
    const id = Number(idCategoria);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID de categoría inválido.', 400);
    }

    const current = await categoriaModel.findById(id);
    if (!current) {
      throw new AppError('Categoría no encontrada.', 404);
    }

    const nombre_categoria =
      payload.nombre_categoria !== undefined
        ? String(payload.nombre_categoria).trim()
        : current.nombre_categoria;
    const slug =
      payload.slug !== undefined ? normalizeSlug(payload.slug) : current.slug;
    const descripcion =
      payload.descripcion !== undefined
        ? payload.descripcion === null
          ? null
          : String(payload.descripcion).trim() || null
        : current.descripcion;
    const imagen =
      payload.imagen !== undefined
        ? payload.imagen === null
          ? null
          : String(payload.imagen).trim() || null
        : current.imagen;

    const errors = [];
    if (!nombre_categoria || nombre_categoria.length < 2 || nombre_categoria.length > 100) {
      errors.push('El nombre de la categoría debe tener entre 2 y 100 caracteres.');
    }
    if (!slug || !SLUG_REGEX.test(slug) || slug.length > 100) {
      errors.push('El slug es inválido.');
    }

    if (errors.length > 0) {
      throw new AppError('Datos de actualización inválidos.', 400, errors);
    }

    if (nombre_categoria !== current.nombre_categoria) {
      const dupNombre = await categoriaModel.findByNombre(nombre_categoria);
      if (dupNombre && Number(dupNombre.id_categoria) !== id) {
        throw new AppError('Ya existe otra categoría con ese nombre.', 409);
      }
    }
    if (slug !== current.slug) {
      const dupSlug = await categoriaModel.findBySlug(slug);
      if (dupSlug && Number(dupSlug.id_categoria) !== id) {
        throw new AppError('Ya existe otra categoría con ese slug.', 409);
      }
    }

    await categoriaModel.update(id, {
      nombre_categoria,
      slug,
      descripcion,
      imagen,
    });

    const updated = await categoriaModel.findById(id);
    return serializeCategoria(updated);
  },

  async remove(idCategoria) {
    const id = Number(idCategoria);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID de categoría inválido.', 400);
    }

    const current = await categoriaModel.findById(id);
    if (!current) {
      throw new AppError('Categoría no encontrada.', 404);
    }

    await categoriaModel.remove(id);
    return { id_categoria: id, eliminada: true };
  },
};

module.exports = categoriaService;
