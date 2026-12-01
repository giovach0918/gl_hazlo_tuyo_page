import React, { useState, useEffect } from 'react';

/**
 * ProductGallery Component
 * Visor de imagen principal LCP (600x600, eager) y miniaturas interactivas opcionales.
 *
 * @param {Object} props
 * @param {string} props.image URL de la imagen principal.
 * @param {string[]} [props.images] Lista opcional de imágenes adicionales.
 * @param {string} props.name Nombre del producto para alt text.
 * @param {string} [props.badge] Texto del badge superior izquierdo.
 */
export const ProductGallery = ({
  image,
  images = [],
  name = '',
  badge = 'Envío Gratis',
}) => {
  const galleryList = images.length > 0 ? images : [image].filter(Boolean);
  const [activeImage, setActiveImage] = useState(image || galleryList[0] || '');

  useEffect(() => {
    setActiveImage(image || galleryList[0] || '');
  }, [image]);

  return (
    <div className="space-y-4">
      <div className="aspect-square bg-marca-crema rounded-3xl overflow-hidden border border-marca-gris/15 shadow-sm relative group">
        <img
          src={activeImage}
          alt={name}
          width={600}
          height={600}
          loading="eager"
          fetchPriority="high"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
        />
        {badge && (
          <div className="absolute top-4 left-4 bg-marca-primario text-white text-xs font-black px-3 py-1.5 rounded-full uppercase tracking-wide shadow-md">
            {badge}
          </div>
        )}
      </div>

      {galleryList.length > 1 && (
        <div className="grid grid-cols-4 gap-3 sm:gap-4" role="group" aria-label="Galería de vistas del producto">
          {galleryList.map((imgUrl, idx) => (
            <button
              key={imgUrl + idx}
              type="button"
              onClick={() => setActiveImage(imgUrl)}
              aria-label={`Ver vista ${idx + 1} de ${name}`}
              aria-pressed={activeImage === imgUrl}
              className={`aspect-square bg-marca-crema rounded-xl overflow-hidden border-2 focus:outline-none focus:ring-2 focus:ring-marca-primario transition-all min-h-[48px] min-w-[48px] ${
                activeImage === imgUrl
                  ? 'border-marca-primario shadow-sm opacity-100'
                  : 'border-transparent hover:border-marca-gris/40 opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={imgUrl}
                alt={`${name} vista ${idx + 1}`}
                width={150}
                height={150}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
