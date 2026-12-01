import React from 'react';

/**
 * VariantSelector Component
 * Selector semántico y accesible de variantes, colores, modelos o niveles de resistencia.
 *
 * @param {Object} props
 * @param {string[]} props.variants Lista de variantes disponibles.
 * @param {string} props.selectedVariant Variante seleccionada actualmente.
 * @param {(variant: string) => void} props.onSelect Callback al cambiar la variante.
 * @param {string} [props.label] Título descriptivo del selector.
 */
export const VariantSelector = ({
  variants = [],
  selectedVariant,
  onSelect = () => {},
  label = 'Variante / Color:',
}) => {
  if (!variants || variants.length === 0) return null;

  return (
    <fieldset className="flex flex-col gap-3 border-0 p-0 m-0">
      <legend className="text-sm font-bold uppercase tracking-wide text-marca-negro mb-1">
        {label}
      </legend>
      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={label}>
        {variants.map((v) => {
          const isSelected = selectedVariant === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(v)}
              className={`inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-all min-h-[48px] min-w-[48px] focus:outline-none focus:ring-2 focus:ring-marca-primario ${
                isSelected
                  ? 'border-marca-primario text-marca-primario bg-marca-primario/10'
                  : 'border-marca-gris/20 bg-white text-marca-gris hover:border-marca-gris/40 hover:text-marca-negro'
              }`}
            >
              {v}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};

export default VariantSelector;
