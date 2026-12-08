import React, { useState, useMemo } from 'react';
import { orderService } from '../../services/orderService';
import { formatCurrency } from '../../utils/formatCurrency';

const LOGISTICS_STATES = [
  'Pendiente',
  'Confirmado',
  'En Preparación',
  'Enviado',
  'Entregado',
];

const ALL_STATES = [...LOGISTICS_STATES, 'Cancelado'];

function getStatusBadgeClasses(estado) {
  switch (estado) {
    case 'Pendiente':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Confirmado':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'En Preparación':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'Enviado':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    case 'Entregado':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Cancelado':
      return 'bg-red-50 text-red-800 border-red-200';
    default:
      return 'bg-zinc-100 text-zinc-700 border-zinc-200';
  }
}

/**
 * AdminOrdersTab
 * Tablero operativo real de Pedidos y Despachos conectado a MySQL (/api/pedidos).
 * Compartido entre `admin` (acceso total incluyendo Cancelado) y `despachador` (estados logísticos).
 */
export function AdminOrdersTab({
  orders = [],
  loading = false,
  canCancelOrders = false,
  onOrdersChanged,
}) {
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [pendingCancelOrder, setPendingCancelOrder] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const allowedTargetStates = canCancelOrders ? ALL_STATES : LOGISTICS_STATES;

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== 'Todos' && order.estado !== statusFilter) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.trim().toLowerCase();
        const haystack = [
          order.codigo_guia,
          order.nombre_destinatario,
          order.documento_destinatario,
          order.correo_contacto,
          order.direccion_envio,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [orders, statusFilter, searchTerm]);

  const executeStatusUpdate = async (order, nextStatus) => {
    setUpdatingId(order.id_pedido);
    setPendingCancelOrder(null);
    setFeedback({ type: '', text: '' });

    try {
      await orderService.updateOrderStatus(order.id_pedido, nextStatus);
      setFeedback({
        type: 'success',
        text: `Guía ${order.codigo_guia} actualizada a "${nextStatus}" exitosamente.`,
      });
      await onOrdersChanged?.({ stockAffected: nextStatus === 'Cancelado' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No fue posible actualizar el estado del pedido.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = async (order, nextStatus) => {
    if (!nextStatus || nextStatus === order.estado) return;

    if (nextStatus === 'Cancelado') {
      setPendingCancelOrder(order);
      return;
    }

    await executeStatusUpdate(order, nextStatus);
  };

  const formatDateTime = (raw) => {
    if (!raw) return '—';
    try {
      return new Date(raw).toLocaleString('es-CO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(raw);
    }
  };

  return (
    <section aria-label="Gestión de pedidos y despachos" className="space-y-6">
      {/* Barra de filtros y búsqueda */}
      <div className="bg-white rounded-3xl shadow-sm border border-zinc-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-corporativa font-black text-marca-negro">
              Tablero Logístico de Pedidos ({filteredOrders.length})
            </h2>
            <p className="text-xs text-marca-gris mt-0.5">
              {canCancelOrders
                ? 'Gestiona despachos en tiempo real. Pasar a "Cancelado" restaura automáticamente el stock en MySQL.'
                : 'Modo Despachador: avanza los estados de preparación, envío y entrega de cada guía.'}
            </p>
          </div>

          <div className="w-full md:w-80">
            <input
              type="search"
              aria-label="Buscar pedido por guía, cliente o dirección"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar guía GL-XXXXXX, cliente, doc..."
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 focus:bg-white text-sm text-marca-negro focus:outline-none focus:ring-2 focus:ring-marca-primario"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['Todos', ...ALL_STATES].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                aria-pressed={active}
                className={`min-h-[48px] px-4 py-2 rounded-xl text-xs font-corporativa font-black uppercase tracking-wider whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                  active
                    ? 'bg-marca-primario text-white shadow-sm'
                    : 'bg-marca-crema/60 text-marca-gris hover:text-marca-negro hover:bg-zinc-100 border border-zinc-200'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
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

      {pendingCancelOrder && (
        <div
          role="alertdialog"
          aria-labelledby="cancel-order-confirm-title"
          className="bg-red-50 border-2 border-red-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="space-y-1">
            <p
              id="cancel-order-confirm-title"
              className="text-sm sm:text-base font-corporativa font-black text-red-900"
            >
              ¿Confirmas cancelar el pedido {pendingCancelOrder.codigo_guia}?
            </p>
            <p className="text-xs text-red-800">
              Esta acción restaurará automáticamente el inventario de sus productos en MySQL y no podrá revertirse.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPendingCancelOrder(null)}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-corporativa font-bold text-marca-negro"
            >
              Mantener Pedido
            </button>
            <button
              type="button"
              disabled={updatingId === pendingCancelOrder.id_pedido}
              onClick={() => executeStatusUpdate(pendingCancelOrder, 'Cancelado')}
              className="min-h-[48px] px-5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-corporativa font-black uppercase tracking-wider"
            >
              Sí, Cancelar Guía
            </button>
          </div>
        </div>
      )}

      {/* Listado de órdenes */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-zinc-200 p-10 text-center text-sm text-marca-gris font-semibold">
          Cargando órdenes reales desde MySQL...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-zinc-200 p-10 text-center space-y-2">
          <p className="text-base font-corporativa font-black text-marca-negro">
            No hay pedidos que coincidan con el filtro seleccionado.
          </p>
          <p className="text-xs text-marca-gris">
            Prueba cambiando el estado o limpiando el término de búsqueda.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id_pedido;
            const isCancelled = order.estado === 'Cancelado';
            const isUpdating = updatingId === order.id_pedido;

            return (
              <article
                key={order.id_pedido}
                className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-hidden transition-all"
              >
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono font-black text-base sm:text-lg text-marca-primario">
                        {order.codigo_guia}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-corporativa font-black uppercase border ${getStatusBadgeClasses(
                          order.estado
                        )}`}
                      >
                        {order.estado}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zinc-100 text-zinc-700">
                        {order.es_invitado ? 'Invitado' : `Cliente #${order.id_cliente}`}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-marca-negro">
                      {order.nombre_destinatario}{' '}
                      <span className="font-normal text-marca-gris">
                        · Doc. {order.documento_destinatario} · Tel. {order.telefono_contacto}
                      </span>
                    </p>
                    <p className="text-xs text-marca-gris">
                      📍 {order.direccion_envio} · {formatDateTime(order.fecha_orden)}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-zinc-100">
                    <div className="sm:text-right mr-2">
                      <p className="text-[11px] uppercase font-bold text-marca-gris">
                        Total Contra Entrega
                      </p>
                      <p className="text-lg font-corporativa font-black text-marca-negro">
                        {formatCurrency(order.total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <label htmlFor={`order-status-${order.id_pedido}`} className="sr-only">
                        Cambiar estado de guía {order.codigo_guia}
                      </label>
                      <select
                        id={`order-status-${order.id_pedido}`}
                        disabled={isCancelled || isUpdating}
                        value={order.estado}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                        className="min-h-[48px] px-3.5 py-2 rounded-xl border border-zinc-300 bg-marca-crema/50 text-xs sm:text-sm font-corporativa font-bold text-marca-negro disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-marca-primario"
                      >
                        {(isCancelled ? ALL_STATES : allowedTargetStates).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOrderId(isExpanded ? null : order.id_pedido)
                        }
                        className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 rounded-xl border border-zinc-200 bg-white hover:border-marca-primario text-xs font-corporativa font-black uppercase tracking-wider text-marca-primario transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario"
                      >
                        {isExpanded ? 'Ocultar' : `Ítems (${order.detalles?.length || 0})`}
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-marca-crema/40 border-t border-zinc-200 p-5 sm:p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 space-y-1">
                        <p className="font-corporativa font-black uppercase text-marca-gris">
                          Snapshot de Entrega
                        </p>
                        <p className="font-bold text-marca-negro text-sm">
                          {order.nombre_destinatario}
                        </p>
                        <p className="text-marca-gris">
                          Documento: {order.documento_destinatario} · Teléfono:{' '}
                          {order.telefono_contacto}
                        </p>
                        <p className="text-marca-gris">Correo: {order.correo_contacto}</p>
                        <p className="text-marca-negro font-semibold pt-1">
                          Dirección: {order.direccion_envio}
                        </p>
                      </div>

                      <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 space-y-1">
                        <p className="font-corporativa font-black uppercase text-marca-gris">
                          Liquidación Financiera
                        </p>
                        <div className="flex justify-between pt-1">
                          <span className="text-marca-gris">Subtotal:</span>
                          <span className="font-bold text-marca-negro">
                            {formatCurrency(order.subtotal)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-marca-gris">
                            Descuento ({order.porcentaje_descuento}% · {order.tipo_descuento}
                            {order.codigo_cupon ? ` ${order.codigo_cupon}` : ''}):
                          </span>
                          <span className="font-bold text-emerald-700">
                            -{formatCurrency(order.descuento_aplicado)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-zinc-100 text-sm">
                          <span className="font-corporativa font-black text-marca-negro">
                            Total Neto:
                          </span>
                          <span className="font-corporativa font-black text-marca-primario">
                            {formatCurrency(order.total)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-zinc-200/80 overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-bold uppercase text-zinc-500">
                            <th className="p-3">SKU</th>
                            <th className="p-3">Producto</th>
                            <th className="p-3">Variante</th>
                            <th className="p-3 text-center">Cant.</th>
                            <th className="p-3 text-right">Unitario</th>
                            <th className="p-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {(order.detalles || []).map((det) => (
                            <tr key={det.id_detalle}>
                              <td className="p-3 font-mono font-bold text-marca-negro">
                                {det.sku_producto}
                              </td>
                              <td className="p-3 font-semibold text-marca-negro">
                                {det.nombre_producto || det.sku_producto}
                              </td>
                              <td className="p-3 text-marca-gris">{det.variante}</td>
                              <td className="p-3 text-center font-bold">{det.cantidad}</td>
                              <td className="p-3 text-right">
                                {formatCurrency(det.precio_unitario)}
                              </td>
                              <td className="p-3 text-right font-bold text-marca-primario">
                                {formatCurrency(det.subtotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AdminOrdersTab;
