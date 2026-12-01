import React from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES_DATA } from '../data/mockData';

/**
 * NotFoundPage Component
 * Vista semántica 404 para rutas inexistentes con botón de retorno al inicio y accesos rápidos a categorías.
 */
export default function NotFoundPage() {
  return (
    <div className="container mx-auto px-4 py-10 sm:py-16 lg:py-20 flex justify-center">
      <section
        aria-labelledby="not-found-title"
        className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-6 sm:p-10 md:p-14 flex flex-col items-center text-center"
      >
        <div
          aria-hidden="true"
          className="w-24 h-24 mb-6 rounded-full bg-marca-primario/10 border border-marca-primario/20 flex items-center justify-center text-marca-primario shadow-sm"
        >
          <span className="text-4xl font-corporativa font-black tracking-tight">404</span>
        </div>

        <p className="inline-flex items-center gap-2 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
          Error 404 — Ruta no encontrada
        </p>

        <h1
          id="not-found-title"
          className="text-3xl sm:text-4xl lg:text-5xl font-corporativa font-black text-marca-negro tracking-tight mb-2"
        >
          Página no encontrada
        </h1>

        <div
          aria-hidden="true"
          className="h-1 w-24 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-6"
        />

        <p className="text-marca-gris text-base sm:text-lg mb-8 leading-relaxed max-w-lg">
          Lo sentimos, la página o producto que buscas no existe o fue movido. Puedes regresar al inicio o explorar directamente nuestras categorías principales.
        </p>

        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-8 py-4 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.6)] hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario mb-12"
        >
          Volver al inicio
        </Link>

        {/* Enlaces rápidos a las 4 categorías */}
        <nav aria-label="Categorías principales" className="w-full pt-8 border-t border-marca-gris/15">
          <h2 className="text-xs font-corporativa font-black uppercase tracking-wider text-marca-gris mb-4">
            Explora nuestras categorías
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 list-none p-0 m-0">
            {CATEGORIES_DATA.slice(0, 4).map((category) => (
              <li key={category.id}>
                <Link
                  to={category.href}
                  className="flex items-center justify-between px-5 py-3.5 min-h-[48px] min-w-[48px] bg-marca-crema/50 border border-marca-gris/15 rounded-xl text-sm font-bold text-marca-negro hover:bg-white hover:border-marca-primario hover:text-marca-primario hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-marca-primario"
                >
                  <span>{category.name || category.title}</span>
                  <span aria-hidden="true" className="text-marca-primario font-black">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>
    </div>
  );
}
