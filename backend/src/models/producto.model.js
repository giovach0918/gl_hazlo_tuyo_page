const { pool } = require('../config/db');

const PRODUCT_SELECT = `
  SELECT
    p.sku_producto,
    p.nombre_producto,
    p.slug,
    p.descripcion,
    p.precio,
    p.precio_anterior,
    p.imagen,
    p.destacado,
    p.variantes,
    p.stock,
    p.id_categoria,
    c.nombre_categoria AS categoria_nombre,
    c.slug AS categoria_slug
  FROM producto p
  INNER JOIN categoria c ON c.id_categoria = p.id_categoria
`;

const productoModel = {
  async findAll({ categoriaId, categoriaSlug, destacado, busqueda } = {}, executor = pool) {
    const conditions = [];
    const params = [];

    if (categoriaId !== undefined && categoriaId !== null) {
      conditions.push('p.id_categoria = ?');
      params.push(categoriaId);
    } else if (categoriaSlug) {
      conditions.push('c.slug = ?');
      params.push(categoriaSlug);
    }

    if (typeof destacado === 'boolean') {
      conditions.push('p.destacado = ?');
      params.push(destacado ? 1 : 0);
    }

    if (busqueda) {
      const likeTerm = `%${busqueda}%`;
      conditions.push(
        '(p.nombre_producto LIKE ? OR p.descripcion LIKE ? OR p.sku_producto LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await executor.query(
      `${PRODUCT_SELECT}
       ${whereClause}
       ORDER BY p.destacado DESC, p.id_categoria ASC, p.nombre_producto ASC`,
      params
    );
    return rows;
  },

  async findBySku(skuProducto, executor = pool) {
    const [rows] = await executor.query(
      `${PRODUCT_SELECT}
       WHERE p.sku_producto = ?
       LIMIT 1`,
      [skuProducto]
    );
    return rows[0] || null;
  },

  async findBySlug(slug, executor = pool) {
    const [rows] = await executor.query(
      `${PRODUCT_SELECT}
       WHERE p.slug = ?
       LIMIT 1`,
      [slug]
    );
    return rows[0] || null;
  },

  async findBySkusForUpdate(skus, executor) {
    if (!Array.isArray(skus) || skus.length === 0) {
      return [];
    }
    const placeholders = skus.map(() => '?').join(', ');
    const [rows] = await executor.query(
      `SELECT
         sku_producto,
         nombre_producto,
         slug,
         precio,
         precio_anterior,
         imagen,
         destacado,
         variantes,
         stock,
         id_categoria
       FROM producto
       WHERE sku_producto IN (${placeholders})
       ORDER BY sku_producto ASC
       FOR UPDATE`,
      skus
    );
    return rows;
  },

  async create(
    {
      sku_producto,
      nombre_producto,
      slug,
      descripcion,
      precio,
      precio_anterior,
      imagen,
      destacado = false,
      variantes = null,
      stock = 0,
      id_categoria,
    },
    executor = pool
  ) {
    const variantesJson = variantes !== null && variantes !== undefined ? JSON.stringify(variantes) : null;
    await executor.query(
      `INSERT INTO producto (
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
         id_categoria
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sku_producto,
        nombre_producto,
        slug,
        descripcion ?? null,
        precio,
        precio_anterior ?? null,
        imagen ?? null,
        destacado ? 1 : 0,
        variantesJson,
        stock,
        id_categoria,
      ]
    );
    return sku_producto;
  },

  async updateBySku(
    skuProducto,
    {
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
    },
    executor = pool
  ) {
    const variantesJson = variantes !== null && variantes !== undefined ? JSON.stringify(variantes) : null;
    const [result] = await executor.query(
      `UPDATE producto
       SET nombre_producto = ?,
           slug = ?,
           descripcion = ?,
           precio = ?,
           precio_anterior = ?,
           imagen = ?,
           destacado = ?,
           variantes = ?,
           stock = ?,
           id_categoria = ?
       WHERE sku_producto = ?`,
      [
        nombre_producto,
        slug,
        descripcion ?? null,
        precio,
        precio_anterior ?? null,
        imagen ?? null,
        destacado ? 1 : 0,
        variantesJson,
        stock,
        id_categoria,
        skuProducto,
      ]
    );
    return result.affectedRows;
  },

  async decrementStock(skuProducto, cantidad, executor) {
    const [result] = await executor.query(
      `UPDATE producto
       SET stock = stock - ?
       WHERE sku_producto = ? AND stock >= ?`,
      [cantidad, skuProducto, cantidad]
    );
    return result.affectedRows;
  },

  async incrementStock(skuProducto, cantidad, executor) {
    const [result] = await executor.query(
      `UPDATE producto
       SET stock = stock + ?
       WHERE sku_producto = ?`,
      [cantidad, skuProducto]
    );
    return result.affectedRows;
  },

  async removeBySku(skuProducto, executor = pool) {
    const [result] = await executor.query(
      `DELETE FROM producto WHERE sku_producto = ?`,
      [skuProducto]
    );
    return result.affectedRows;
  },
};

module.exports = productoModel;
