import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { couponService } from '../services/couponService';
import { clientService } from '../services/clientService';
import { newsletterService } from '../services/newsletterService';
import { formatCurrency } from '../utils/formatCurrency';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminCatalogTab } from '../components/admin/AdminCatalogTab';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';

/**
 * AdminProducts Page (/admin y /despacho)
 * Centro Operativo Full-Stack conectado en tiempo real a MySQL:
 * - Si `user.rol === 'admin'`: acceso completo a KPIs, Pedidos y Logística, Catálogo/Cupones y Clientes/Roles/Seguridad.
 * - Si `user.rol === 'despachador'`: vista dedicada exclusivamente a Pedidos y Logística.
 */
export default function AdminProducts() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'admin';

  const [activeTab, setActiveTab] = useState('pedidos'); // 'pedidos' | 'catalogo' | 'usuarios'
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [clients, setClients] = useState([]);
  const [subscribers, setSubscribers] = useState([]);

  const loadOrdersData = useCallback(async () => {
    const list = await orderService.getAllOrders();
    setOrders(list);
  }, []);

  const loadCatalogData = useCallback(async () => {
    if (!isAdmin) return;
    const [prods, cats, coups] = await Promise.all([
      productService.getProducts({ useFallback: false }),
      categoryService.getCategories({ useFallback: false }),
      couponService.getAllCoupons(),
    ]);
    setProducts(prods);
    setCategories(cats);
    setCoupons(coups);
  }, [isAdmin]);

  const loadUsersData = useCallback(async () => {
    if (!isAdmin) return;
    const [cls, subs] = await Promise.all([
      clientService.getAllClients(),
      newsletterService.getAllSubscribers().catch(() => []),
    ]);
    setClients(cls);
    setSubscribers(subs);
  }, [isAdmin]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      if (isAdmin) {
        await Promise.all([loadOrdersData(), loadCatalogData(), loadUsersData()]);
      } else {
        await loadOrdersData();
      }
    } catch (err) {
      setLoadError(
        err?.message || 'No fue posible sincronizar los datos operativos con el servidor.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, loadOrdersData, loadCatalogData, loadUsersData]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // KPIs en tiempo real
  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.estado !== 'Cancelado');
    const revenue = activeOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const toDispatch = orders.filter((o) =>
      ['Pendiente', 'Confirmado', 'En Preparación'].includes(o.estado)
    ).length;
    const inTransit = orders.filter((o) => o.estado === 'Enviado').length;
    const delivered = orders.filter((o) => o.estado === 'Entregado').length;
    const lowStock = products.filter((p) => Number(p.stock) <= 5).length;
    const suspendedUsers = clients.filter((c) => !c.activo).length;

    return {
      revenue,
      toDispatch,
      inTransit,
      delivered,
      lowStock,
      totalClients: clients.length,
      suspendedUsers,
    };
  }, [orders, products, clients]);

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12 max-w-7xl space-y-8">
      {/* Cabecera Operativa */}
      <header className="bg-[#0A0B26] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center bg-marca-primario text-white px-3 py-1 rounded-full text-xs font-corporativa font-black uppercase tracking-wider">
              {isAdmin ? 'Centro de Administración GL' : 'Centro Logístico de Despachos'}
            </span>
            <span className="inline-flex items-center bg-emerald-400/15 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold">
              MySQL en Vivo · Rol: {user?.rol}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-corporativa font-black tracking-tight">
            {isAdmin
              ? 'Panel Operativo, Catálogo y Seguridad'
              : 'Gestión de Pedidos y Guías de Envío'}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300">
            Sesión activa: {user?.nombres} {user?.apellidos} ({user?.correo})
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={loading}
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-corporativa font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-white w-full md:w-auto"
        >
          {loading ? 'Sincronizando...' : '↻ Actualizar Datos'}
        </button>
      </header>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold"
        >
          {loadError}
        </div>
      )}

      {/* Tarjetas KPI */}
      {isAdmin ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">Ventas Activas</p>
            <p className="text-2xl font-corporativa font-black text-marca-primario mt-1">
              {formatCurrency(metrics.revenue)}
            </p>
            <p className="text-xs text-marca-gris mt-1">{orders.length} pedidos registrados</p>
          </div>

          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">Por Despachar</p>
            <p className="text-2xl font-corporativa font-black text-amber-700 mt-1">
              {metrics.toDispatch}
            </p>
            <p className="text-xs text-marca-gris mt-1">
              {metrics.inTransit} en tránsito · {metrics.delivered} entregados
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">Alerta de Stock (≤ 5)</p>
            <p className="text-2xl font-corporativa font-black text-marca-negro mt-1">
              {metrics.lowStock}
            </p>
            <p className="text-xs text-marca-gris mt-1">
              de {products.length} referencias en catálogo
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">Cuentas Registradas</p>
            <p className="text-2xl font-corporativa font-black text-marca-negro mt-1">
              {metrics.totalClients}
            </p>
            <p className="text-xs text-marca-gris mt-1">
              {metrics.suspendedUsers} suspendidas · {subscribers.length} en newsletter
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">
              Pendientes / En Preparación
            </p>
            <p className="text-2xl font-corporativa font-black text-amber-700 mt-1">
              {metrics.toDispatch}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">En Tránsito (Enviados)</p>
            <p className="text-2xl font-corporativa font-black text-marca-primario mt-1">
              {metrics.inTransit}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase text-marca-gris">Entregados</p>
            <p className="text-2xl font-corporativa font-black text-emerald-700 mt-1">
              {metrics.delivered}
            </p>
          </div>
        </div>
      )}

      {/* Pestañas principales (solo Admin ve Catálogo y Usuarios) */}
      {isAdmin && (
        <nav
          aria-label="Secciones del panel administrativo"
          className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3"
        >
          {[
            { id: 'pedidos', label: `1. Pedidos y Logística (${orders.length})` },
            { id: 'catalogo', label: `2. Catálogo y Cupones (${products.length} SKUs)` },
            { id: 'usuarios', label: `3. Clientes, Roles y Seguridad (${clients.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[48px] px-5 py-3 rounded-2xl text-xs sm:text-sm font-corporativa font-black uppercase tracking-wider transition-all focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                activeTab === tab.id
                  ? 'bg-marca-primario text-white shadow-md'
                  : 'bg-white text-marca-negro border border-zinc-200 hover:border-marca-primario/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      )}

      {/* Contenido activo */}
      {(!isAdmin || activeTab === 'pedidos') && (
        <AdminOrdersTab
          orders={orders}
          loading={loading}
          canCancelOrders={isAdmin}
          onOrdersChanged={async ({ stockAffected } = {}) => {
            await loadOrdersData();
            if (isAdmin && stockAffected) {
              await loadCatalogData();
            }
          }}
        />
      )}

      {isAdmin && activeTab === 'catalogo' && (
        <AdminCatalogTab
          products={products}
          categories={categories}
          coupons={coupons}
          onCatalogChanged={loadCatalogData}
        />
      )}

      {isAdmin && activeTab === 'usuarios' && (
        <AdminUsersTab
          clients={clients}
          subscribers={subscribers}
          currentAdminId={user?.id_cliente}
          onUsersChanged={loadUsersData}
        />
      )}
    </div>
  );
}
