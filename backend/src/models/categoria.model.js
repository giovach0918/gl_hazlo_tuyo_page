const { pool } = require('../config/db');

const categoriaModel = {
  async findAll(executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         c.id_categoria,
         c.nombre_categoria,
         c.slug,
         c.descripcion,
         c.imagen,
         COUNT(p.sku_producto) AS total_productos
       FROM categoria c
       LEFT JOIN producto p ON p.id_categoria = c.id_categoria
       GROUP BY c.id_categoria, c.nombre_categoria, c.slug, c.descripcion, c.imagen
       ORDER BY c.id_categoria ASC`
    );
    return rows;
  },

  async findById(idCategoria, executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         c.id_categoria,
         c.nombre_categoria,
         c.slug,
         c.descripcion,
         c.imagen,
         COUNT(p.sku_producto) AS total_productos
       FROM categoria c
       LEFT JOIN producto p ON p.id_categoria = c.id_categoria
       WHERE c.id_categoria = ?
       GROUP BY c.id_categoria, c.nombre_categoria, c.slug, c.descripcion, c.imagen
       LIMIT 1`,
      [idCategoria]
    );
    return rows[0] || null;
  },

  async findBySlug(slug, executor = pool) {
    const [rows] = await executor.query(
      `SELECT
         c.id_categoria,
         c.nombre_categoria,
         c.slug,
         c.descripcion,
         c.imagen,
         COUNT(p.sku_producto) AS total_productos
       FROM categoria c
       LEFT JOIN producto p ON p.id_categoria = c.id_categoria
       WHERE c.slug = ?
       GROUP BY c.id_categoria, c.nombre_categoria, c.slug, c.descripcion, c.imagen
       LIMIT 1`,
      [slug]
    );
    return rows[0] || null;
  },

  async findByNombre(nombreCategoria, executor = pool) {
    const [rows] = await executor.query(
      `SELECT id_categoria, nombre_categoria, slug, descripcion, imagen
       FROM categoria
       WHERE nombre_categoria = ?
       LIMIT 1`,
      [nombreCategoria]
    );
    return rows[0] || null;
  },

  async create({ nombre_categoria, slug, descripcion, imagen }, executor = pool) {
    const [result] = await executor.query(
      `INSERT INTO categoria (nombre_categoria, slug, descripcion, imagen)
       VALUES (?, ?, ?, ?)`,
      [nombre_categoria, slug, descripcion ?? null, imagen ?? null]
    );
    return result.insertId;
  },

  async update(idCategoria, { nombre_categoria, slug, descripcion, imagen }, executor = pool) {
    const [result] = await executor.query(
      `UPDATE categoria
       SET nombre_categoria = ?,
           slug = ?,
           descripcion = ?,
           imagen = ?
       WHERE id_categoria = ?`,
      [nombre_categoria, slug, descripcion ?? null, imagen ?? null, idCategoria]
    );
    return result.affectedRows;
  },

  async remove(idCategoria, executor = pool) {
    const [result] = await executor.query(
      `DELETE FROM categoria WHERE id_categoria = ?`,
      [idCategoria]
    );
    return result.affectedRows;
  },
};

module.exports = categoriaModel;
