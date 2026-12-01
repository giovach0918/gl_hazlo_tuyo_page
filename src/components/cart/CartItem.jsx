import React from 'react';
import { formatCurrency } from '../../utils/formatCurrency';
import { cn } from '../../utils/cn';

/**
 * CartItem Component
 * Fila atómica de producto dentro del carrito con controles de cantidad y eliminación.
 *
 * @param {Object} props
 * @param {{ id: string, name: string, variant?: string, price: number, quantity: number, image: string }} props.item
 * @param {(id: string, newQty: number) => void} props.onUpdateQuantity
 * @param {(id: string) => void} props.onRemoveItem
 */
export const CartItem = ({
  item,
  onUpdateQuantity = () => {},
  onRemoveItem = () => {},
}) => {
  if (!item) return null;

  return (
    <li className="flex gap-4 pb-5 items-center last:pb-0">
      {/* Imagen de Producto */}
      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-marca-crema border border-marca-gris/15 flex-shrink-0">
        <img
          src={item.image}
          alt={item.name}
          width={96}
          height={96}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Detalles y Acciones */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-sm text-marca-negro line-clamp-2 leading-snug">
            {item.name}
          </h3>
          {item.variant && (
            <p className="text-xs text-marca-gris mt-0.5">
              Variante: <span className="font-medium text-marca-negro/80">{item.variant}</span>
            </p>
          )}
          <p className="text-base font-black text-marca-primario mt-1.5">
            {formatCurrency(item.price)}
          </p>
        </div>

        {/* Controles de Cantidad y Eliminación */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-marca-gris/5">
          <div className="flex items-center border border-marca-gris/25 rounded-xl bg-marca-crema/40 overflow-hidden">
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label={`Reducir cantidad de ${item.name}`}
              className={cn(
                'p-2 min-h-[48px] min-w-[48px] flex items-center justify-center text-marca-negro font-bold transition-colors',
                'hover:bg-marca-primario/10 active:bg-marca-primario/20 disabled:opacity-25 disabled:cursor-not-allowed',
                'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-marca-primario'
              )}
            >
              -
            </button>
            <span className="px-2.5 min-w-[24px] text-center text-xs font-bold text-marca-negro">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
              aria-label={`Aumentar cantidad de ${item.name}`}
              className={cn(
                'p-2 min-h-[48px] min-w-[48px] flex items-center justify-center text-marca-negro font-bold transition-colors',
                'hover:bg-marca-primario/10 active:bg-marca-primario/20',
                'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-marca-primario'
              )}
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => onRemoveItem(item.id)}
            aria-label={`Eliminar ${item.name} del carrito`}
            className="text-xs font-bold text-red-500 hover:text-red-700 hover:bg-red-50 min-h-[48px] min-w-[48px] px-3 rounded-lg flex items-center justify-center transition-colors underline decoration-red-300 underline-offset-4 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
};

export default CartItem;
