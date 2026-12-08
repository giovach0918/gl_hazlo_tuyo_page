import React, { useState, useMemo } from 'react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { couponService } from '../../services/couponService';
import { formatCurrency } from '../../utils/formatCurrency';

function slugifyText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_PRODUCT = {
  sku_producto: '',
  nombre_producto: '',
  slug: '',
  descripcion: '',
  precio: '',
  precio_anterior: '',
  stock: '15',
  id_categoria: '',
  imagen: '/assets/prod-facial.jpg',
  variantes_texto: 'Estándar',
  destacado: false,
};

const EMPTY_CATEGORY = {
  nombre_categoria: '',
  slug: '',
  descripcion: '',
  imagen: '/assets/cat-masajeadores.jpg',
};

const EMPTY_COUPON = {
  codigo: '',
  descripcion: '',
  porcentaje_descuento: '10',
  monto_minimo: '0',
  solo_registrados: false,
  activo: true,
  usos_maximos: '',
  fecha_fin: '',
};

/**
 * AdminCatalogTab
 * Gestión real sobre MySQL de Productos, Categorías y Cupones (exclusivo rol `admin`).
 */
export function AdminCatalogTab({
  products = [],
  categories = [],
  coupons = [],
  onCatalogChanged,
}) {
  const [subTab, setSubTab] = useState('productos'); // 'productos' | 'categorias' | 'cupones'
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null); // { kind, id, label }

  // --- Estado Productos ---
  const [productSearch, setProductSearch] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingSku, setEditingSku] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  // --- Estado Categorías ---
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);

  // --- Estado Cupones ---
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponForm, setCouponForm] = useState(EMPTY_COUPON);

  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return products;
    const q = productSearch.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.sku_producto?.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  // ================= PRODUCTOS =================
  const openCreateProduct = () => {
    setEditingSku(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      id_categoria: categories[0]?.id_categoria ? String(categories[0].id_categoria) : '1',
    });
    setFeedback({ type: '', text: '' });
    setShowProductForm(true);
  };

  const openEditProduct = (prod) => {
    setEditingSku(prod.sku_producto);
    setProductForm({
      sku_producto: prod.sku_producto,
      nombre_producto: prod.name || '',
      slug: prod.slug || '',
      descripcion: prod.description || '',
      precio: String(prod.price ?? ''),
      precio_anterior: prod.originalPrice !== null && prod.originalPrice !== undefined ? String(prod.originalPrice) : '',
      stock: String(prod.stock ?? 0),
      id_categoria: String(prod.id_categoria || categories[0]?.id_categoria || 1),
      imagen: prod.image || '',
      variantes_texto: Array.isArray(prod.variants) ? prod.variants.join(', ') : 'Estándar',
      destacado: Boolean(prod.isFeatured),
    });
    setFeedback({ type: '', text: '' });
    setShowProductForm(true);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    const variantes = productForm.variantes_texto
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);

    const payload = {
      sku_producto: productForm.sku_producto.trim().toUpperCase(),
      nombre_producto: productForm.nombre_producto.trim(),
      slug: (productForm.slug.trim() || slugifyText(productForm.nombre_producto)).toLowerCase(),
      descripcion: productForm.descripcion.trim() || null,
      precio: Number(productForm.precio),
      precio_anterior:
        productForm.precio_anterior !== '' ? Number(productForm.precio_anterior) : null,
      stock: Number(productForm.stock),
      id_categoria: Number(productForm.id_categoria),
      imagen: productForm.imagen.trim() || null,
      variantes: variantes.length > 0 ? variantes : ['Estándar'],
      destacado: Boolean(productForm.destacado),
    };

    try {
      if (editingSku) {
        await productService.updateProduct(editingSku, payload);
        setFeedback({ type: 'success', text: `Producto ${editingSku} actualizado en MySQL.` });
      } else {
        await productService.createProduct(payload);
        setFeedback({
          type: 'success',
          text: `Producto ${payload.sku_producto} creado exitosamente.`,
        });
      }
      setShowProductForm(false);
      setEditingSku(null);
      await onCatalogChanged?.();
    } catch (err) {
      const detail = Array.isArray(err?.errors) && err.errors.length > 0 ? ` (${err.errors[0]})` : '';
      setFeedback({
        type: 'error',
        text: `${err?.message || 'Error al guardar el producto.'}${detail}`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = (prod) => {
    setPendingDelete({
      kind: 'producto',
      id: prod.sku_producto,
      label: `el producto "${prod.name}" (${prod.sku_producto})`,
    });
  };

  // ================= CATEGORÍAS =================
  const openCreateCategory = () => {
    setEditingCategoryId(null);
    setCategoryForm(EMPTY_CATEGORY);
    setFeedback({ type: '', text: '' });
    setShowCategoryForm(true);
  };

  const openEditCategory = (cat) => {
    setEditingCategoryId(cat.id_categoria);
    setCategoryForm({
      nombre_categoria: cat.name || '',
      slug: cat.slug || '',
      descripcion: cat.description || '',
      imagen: cat.image || '',
    });
    setFeedback({ type: '', text: '' });
    setShowCategoryForm(true);
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      nombre_categoria: categoryForm.nombre_categoria.trim(),
      slug: (categoryForm.slug.trim() || slugifyText(categoryForm.nombre_categoria)).toLowerCase(),
      descripcion: categoryForm.descripcion.trim() || null,
      imagen: categoryForm.imagen.trim() || null,
    };

    try {
      if (editingCategoryId) {
        await categoryService.updateCategory(editingCategoryId, payload);
        setFeedback({ type: 'success', text: 'Categoría actualizada correctamente.' });
      } else {
        await categoryService.createCategory(payload);
        setFeedback({ type: 'success', text: 'Categoría creada exitosamente.' });
      }
      setShowCategoryForm(false);
      setEditingCategoryId(null);
      await onCatalogChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Error al guardar la categoría.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = (cat) => {
    setPendingDelete({
      kind: 'categoria',
      id: cat.id_categoria,
      label: `la categoría "${cat.name}"`,
    });
  };

  // ================= CUPONES =================
  const openCreateCoupon = () => {
    setEditingCouponId(null);
    setCouponForm(EMPTY_COUPON);
    setFeedback({ type: '', text: '' });
    setShowCouponForm(true);
  };

  const openEditCoupon = (c) => {
    setEditingCouponId(c.id_cupon);
    setCouponForm({
      codigo: c.codigo || '',
      descripcion: c.descripcion || '',
      porcentaje_descuento: String(c.porcentaje_descuento ?? 10),
      monto_minimo: String(c.monto_minimo ?? 0),
      solo_registrados: Boolean(c.solo_registrados),
      activo: Boolean(c.activo),
      usos_maximos: c.usos_maximos !== null && c.usos_maximos !== undefined ? String(c.usos_maximos) : '',
      fecha_fin: c.fecha_fin ? String(c.fecha_fin).slice(0, 10) : '',
    });
    setFeedback({ type: '', text: '' });
    setShowCouponForm(true);
  };

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      codigo: couponForm.codigo.trim().toUpperCase(),
      descripcion: couponForm.descripcion.trim() || null,
      porcentaje_descuento: Number(couponForm.porcentaje_descuento),
      monto_minimo: Number(couponForm.monto_minimo || 0),
      solo_registrados: Boolean(couponForm.solo_registrados),
      activo: Boolean(couponForm.activo),
      usos_maximos: couponForm.usos_maximos !== '' ? Number(couponForm.usos_maximos) : null,
      fecha_fin: couponForm.fecha_fin ? `${couponForm.fecha_fin} 23:59:59` : null,
    };

    try {
      if (editingCouponId) {
        await couponService.updateCoupon(editingCouponId, payload);
        setFeedback({ type: 'success', text: `Cupón ${payload.codigo} actualizado.` });
      } else {
        await couponService.createCoupon(payload);
        setFeedback({ type: 'success', text: `Cupón ${payload.codigo} creado.` });
      }
      setShowCouponForm(false);
      setEditingCouponId(null);
      await onCatalogChanged?.();
    } catch (err) {
      const detail = Array.isArray(err?.errors) && err.errors.length > 0 ? ` (${err.errors[0]})` : '';
      setFeedback({
        type: 'error',
        text: `${err?.message || 'Error al guardar el cupón.'}${detail}`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCouponActive = async (c) => {
    setBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      await couponService.updateCoupon(c.id_cupon, { activo: !Boolean(c.activo) });
      setFeedback({
        type: 'success',
        text: `Cupón ${c.codigo} ${!c.activo ? 'activado' : 'pausado'} exitosamente.`,
      });
      await onCatalogChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No se pudo cambiar el estado del cupón.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCoupon = (c) => {
    setPendingDelete({
      kind: 'cupon',
      id: c.id_cupon,
      label: `el cupón "${c.codigo}"`,
    });
  };

  const executePendingDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      if (target.kind === 'producto') {
        await productService.deleteProduct(target.id);
        setFeedback({ type: 'success', text: `Producto ${target.id} eliminado correctamente.` });
      } else if (target.kind === 'categoria') {
        await categoryService.deleteCategory(target.id);
        setFeedback({ type: 'success', text: 'Categoría eliminada correctamente.' });
      } else if (target.kind === 'cupon') {
        await couponService.deleteCoupon(target.id);
        setFeedback({ type: 'success', text: 'Cupón eliminado correctamente.' });
      }
      await onCatalogChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No fue posible completar la eliminación.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Gestión de catálogo y cupones" className="space-y-6">
      {/* Sub-navegación */}
      <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl p-2 border border-zinc-200 shadow-sm w-fit">
        {[
          { id: 'productos', label: `Productos (${products.length})` },
          { id: 'categorias', label: `Categorías (${categories.length})` },
          { id: 'cupones', label: `Cupones (${coupons.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSubTab(item.id);
              setFeedback({ type: '', text: '' });
            }}
            className={`min-h-[48px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-corporativa font-black uppercase tracking-wider transition-all focus:outline-none focus:ring-2 focus:ring-marca-primario ${
              subTab === item.id
                ? 'bg-[#0A0B26] text-white shadow-sm'
                : 'text-marca-gris hover:text-marca-negro hover:bg-zinc-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div
          role="status"
          className={`p-4 rounded-2xl text-sm font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {pendingDelete && (
        <div
          role="alertdialog"
          aria-labelledby="catalog-delete-confirm-title"
          className="bg-red-50 border-2 border-red-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="space-y-0.5">
            <p
              id="catalog-delete-confirm-title"
              className="text-sm sm:text-base font-corporativa font-black text-red-900"
            >
              ¿Confirmas eliminar {pendingDelete.label}?
            </p>
            <p className="text-xs text-red-800">
              Si el registro tiene pedidos históricos asociados, MySQL protegerá la integridad referencial.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-corporativa font-bold text-marca-negro"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={executePendingDelete}
              className="min-h-[48px] px-5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-corporativa font-black uppercase tracking-wider"
            >
              Confirmar Eliminación
            </button>
          </div>
        </div>
      )}

      {/* ================= VISTA PRODUCTOS ================= */}
      {subTab === 'productos' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <input
              type="search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Filtrar por SKU, nombre o categoría..."
              className="w-full sm:w-80 min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 focus:bg-white text-sm text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario"
            />
            <button
              type="button"
              onClick={() => (showProductForm ? setShowProductForm(false) : openCreateProduct())}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-marca-primario"
            >
              {showProductForm ? 'Cerrar Formulario' : '+ Nuevo Producto'}
            </button>
          </div>

          {showProductForm && (
            <form
              onSubmit={handleProductSubmit}
              className="bg-white rounded-3xl border-2 border-marca-primario/25 p-6 sm:p-8 space-y-4 shadow-lg"
            >
              <h3 className="text-lg font-corporativa font-black text-marca-negro">
                {editingSku ? `Editar Producto (${editingSku})` : 'Crear Nuevo Producto en MySQL'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    SKU Producto *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingSku)}
                    value={productForm.sku_producto}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, sku_producto: e.target.value.toUpperCase() }))
                    }
                    placeholder="Ej: GL-MASAJE-PRO2"
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/30 disabled:opacity-60 font-mono text-sm font-bold"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.nombre_producto}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProductForm((p) => ({
                        ...p,
                        nombre_producto: val,
                        slug: editingSku ? p.slug : slugifyText(val),
                      }));
                    }}
                    placeholder="Nombre comercial"
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Slug URL *</label>
                  <input
                    type="text"
                    required
                    value={productForm.slug}
                    onChange={(e) => setProductForm((p) => ({ ...p, slug: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Precio (COP) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={productForm.precio}
                    onChange={(e) => setProductForm((p) => ({ ...p, precio: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Precio Anterior
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={productForm.precio_anterior}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, precio_anterior: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Stock *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Categoría *</label>
                  <select
                    required
                    value={productForm.id_categoria}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, id_categoria: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm font-semibold"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id_categoria} value={cat.id_categoria}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Ruta/URL Imagen
                  </label>
                  <input
                    type="text"
                    value={productForm.imagen}
                    onChange={(e) => setProductForm((p) => ({ ...p, imagen: e.target.value }))}
                    placeholder="/assets/prod-facial.jpg"
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Variantes (separadas por coma)
                  </label>
                  <input
                    type="text"
                    value={productForm.variantes_texto}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, variantes_texto: e.target.value }))
                    }
                    placeholder="Negro Mate, Blanco Perla"
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase text-marca-gris">Descripción</label>
                <textarea
                  rows={2}
                  value={productForm.descripcion}
                  onChange={(e) => setProductForm((p) => ({ ...p, descripcion: e.target.value }))}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <div className="flex items-center justify-between flex-wrap gap-4 pt-2">
                <label className="inline-flex items-center gap-2.5 min-h-[48px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.destacado}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, destacado: e.target.checked }))
                    }
                    className="h-5 w-5 accent-marca-primario rounded"
                  />
                  <span className="text-sm font-bold text-marca-negro">
                    Mostrar como producto destacado en portada
                  </span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl border border-zinc-200 text-xs font-corporativa font-bold uppercase"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[48px] px-6 py-2.5 rounded-xl bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-corporativa font-black uppercase tracking-wider shadow-md"
                  >
                    {busy ? 'Guardando...' : editingSku ? 'Actualizar Producto' : 'Crear Producto'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-500 uppercase">
                  <th className="p-4">Producto / SKU</th>
                  <th className="p-4">Categoría</th>
                  <th className="p-4">Precio</th>
                  <th className="p-4">Inventario</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-sm">
                {filteredProducts.map((p) => (
                  <tr key={p.sku_producto} className="hover:bg-zinc-50 transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={p.image || 'https://placehold.co/80x80?text=GL'}
                        alt={p.name}
                        width={44}
                        height={44}
                        loading="lazy"
                        className="w-11 h-11 rounded-xl object-cover border border-zinc-200 shrink-0"
                      />
                      <div>
                        <p className="font-bold text-marca-negro leading-snug">{p.name}</p>
                        <p className="text-xs font-mono text-marca-gris">
                          {p.sku_producto} {p.isFeatured ? '· ★ Destacado' : ''}
                        </p>
                      </div>
                    </td>
                    <td className="p-4 text-zinc-600 font-medium">{p.category || 'General'}</td>
                    <td className="p-4 font-corporativa font-black text-marca-primario">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center text-xs font-bold px-3 py-1 rounded-full ${
                          p.stock === 0
                            ? 'bg-red-100 text-red-800'
                            : p.stock <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {p.stock} uds.
                      </span>
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="min-h-[48px] min-w-[48px] px-3.5 py-2 rounded-xl text-marca-primario hover:bg-marca-primario/10 font-bold text-xs"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="min-h-[48px] min-w-[48px] px-3.5 py-2 rounded-xl text-red-700 hover:bg-red-50 font-bold text-xs"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= VISTA CATEGORÍAS ================= */}
      {subTab === 'categorias' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                showCategoryForm ? setShowCategoryForm(false) : openCreateCategory()
              }
              className="min-h-[48px] px-6 py-3 rounded-xl bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider shadow-md"
            >
              {showCategoryForm ? 'Cerrar Formulario' : '+ Nueva Categoría'}
            </button>
          </div>

          {showCategoryForm && (
            <form
              onSubmit={handleCategorySubmit}
              className="bg-white rounded-3xl border-2 border-marca-primario/25 p-6 space-y-4 shadow-lg"
            >
              <h3 className="text-lg font-corporativa font-black text-marca-negro">
                {editingCategoryId ? 'Editar Categoría' : 'Nueva Categoría'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={categoryForm.nombre_categoria}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategoryForm((p) => ({
                        ...p,
                        nombre_categoria: val,
                        slug: editingCategoryId ? p.slug : slugifyText(val),
                      }));
                    }}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Slug *</label>
                  <input
                    type="text"
                    required
                    value={categoryForm.slug}
                    onChange={(e) => setCategoryForm((p) => ({ ...p, slug: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Imagen</label>
                  <input
                    type="text"
                    value={categoryForm.imagen}
                    onChange={(e) => setCategoryForm((p) => ({ ...p, imagen: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase text-marca-gris">Descripción</label>
                <input
                  type="text"
                  value={categoryForm.descripcion}
                  onChange={(e) =>
                    setCategoryForm((p) => ({ ...p, descripcion: e.target.value }))
                  }
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCategoryForm(false)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[48px] px-6 py-2.5 rounded-xl bg-marca-primario text-white text-xs font-corporativa font-black uppercase"
                >
                  {busy ? 'Guardando...' : 'Guardar Categoría'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <article
                key={cat.id_categoria}
                className="bg-white rounded-3xl border border-zinc-200 p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-corporativa font-black text-base text-marca-negro">
                      {cat.name}
                    </h3>
                    <span className="text-xs font-mono text-marca-gris">/{cat.slug}</span>
                  </div>
                  <p className="text-xs text-marca-gris mt-1 line-clamp-2">{cat.description}</p>
                  <p className="text-xs font-bold text-marca-primario mt-2">
                    {cat.total_productos} productos vinculados
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="min-h-[48px] min-w-[48px] px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-bold text-marca-primario hover:bg-marca-primario/10"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="min-h-[48px] min-w-[48px] px-3.5 py-2 rounded-xl border border-red-200 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ================= VISTA CUPONES ================= */}
      {subTab === 'cupones' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-corporativa font-black text-marca-negro">
                Campañas de Cupones Promocionales
              </h3>
              <p className="text-xs text-marca-gris">
                Activa o pausa cupones de campaña en un clic. Los cupones nunca se acumulan con el 10 % de primera compra.
              </p>
            </div>
            <button
              type="button"
              onClick={() => (showCouponForm ? setShowCouponForm(false) : openCreateCoupon())}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-xs sm:text-sm uppercase tracking-wider shadow-md"
            >
              {showCouponForm ? 'Cerrar Formulario' : '+ Nuevo Cupón'}
            </button>
          </div>

          {showCouponForm && (
            <form
              onSubmit={handleCouponSubmit}
              className="bg-white rounded-3xl border-2 border-marca-primario/25 p-6 space-y-4 shadow-lg"
            >
              <h3 className="text-lg font-corporativa font-black text-marca-negro">
                {editingCouponId ? 'Editar Cupón' : 'Crear Cupón de Campaña'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">Código *</label>
                  <input
                    type="text"
                    required
                    value={couponForm.codigo}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, codigo: e.target.value.toUpperCase() }))
                    }
                    placeholder="Ej: BIENESTAR15"
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 font-mono font-bold text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    % Descuento *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    step="0.5"
                    required
                    value={couponForm.porcentaje_descuento}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, porcentaje_descuento: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Monto Mínimo (COP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={couponForm.monto_minimo}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, monto_minimo: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Usos Máximos (vacío = ilimitado)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={couponForm.usos_maximos}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, usos_maximos: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-marca-gris">Descripción</label>
                  <input
                    type="text"
                    value={couponForm.descripcion}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, descripcion: e.target.value }))
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase text-marca-gris">
                    Fecha Fin (opcional)
                  </label>
                  <input
                    type="date"
                    value={couponForm.fecha_fin}
                    onChange={(e) => setCouponForm((p) => ({ ...p, fecha_fin: e.target.value }))}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 min-h-[48px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={couponForm.solo_registrados}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, solo_registrados: e.target.checked }))
                      }
                      className="h-5 w-5 accent-marca-primario rounded"
                    />
                    <span className="text-sm font-bold text-marca-negro">
                      Exclusivo clientes registrados
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 min-h-[48px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={couponForm.activo}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, activo: e.target.checked }))
                      }
                      className="h-5 w-5 accent-emerald-600 rounded"
                    />
                    <span className="text-sm font-bold text-emerald-800">Cupón activo</span>
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCouponForm(false)}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold uppercase"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[48px] px-6 py-2.5 rounded-xl bg-marca-primario text-white text-xs font-corporativa font-black uppercase"
                  >
                    {busy ? 'Guardando...' : 'Guardar Cupón'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <article
                key={c.id_cupon}
                className={`bg-white rounded-3xl border p-5 flex flex-col justify-between gap-4 ${
                  c.activo ? 'border-emerald-300' : 'border-zinc-200 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-lg text-marca-primario">
                      {c.codigo}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-corporativa font-black uppercase ${
                        c.activo
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {c.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                  <p className="text-2xl font-corporativa font-black text-marca-negro">
                    -{c.porcentaje_descuento}% OFF
                  </p>
                  <p className="text-xs text-marca-gris">
                    Mínimo: {formatCurrency(c.monto_minimo || 0)} ·{' '}
                    {c.solo_registrados ? 'Solo registrados' : 'Público / Invitados'}
                  </p>
                  <p className="text-xs font-semibold text-marca-negro">
                    Usos: {c.usos_actuales} / {c.usos_maximos ?? '∞'}
                  </p>
                </div>

                <div className="flex items-center flex-wrap gap-2 pt-3 border-t border-zinc-100">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleCouponActive(c)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-corporativa font-black uppercase ${
                      c.activo
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {c.activo ? 'Pausar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEditCoupon(c)}
                    className="min-h-[48px] px-3 py-2 rounded-xl border border-zinc-200 text-xs font-bold text-marca-primario"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteCoupon(c)}
                    className="min-h-[48px] px-3 py-2 rounded-xl border border-red-200 text-xs font-bold text-red-700 ml-auto"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminCatalogTab;
