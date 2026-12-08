import React, { useState } from 'react';
import {
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  Store,
  Tag,
  X,
} from 'lucide-react';

export default function Header({
  settings,
  categories,
  selectedCategory,
  onSelectCategory,
  pricingMode,
  onChangePricingMode,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onResetHome,
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleCategoryClick = (slug) => {
    onSelectCategory(slug);
    setMobileNavOpen(false);
    const catalogEl = document.getElementById('catalogo');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="site-header" id="site-header">
      <div className="container">
        <div className="header-main">
          {/* Brand + Logo Slot */}
          <button
            type="button"
            className="brand-block"
            onClick={onResetHome}
            id="brand-home-btn"
            aria-label="Ir al inicio de Papelería Gladymar S.A.S."
          >
            <div className="brand-logo-slot" title="Espacio configurable para logotipo">
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="Logotipo Papelería Gladymar S.A.S." />
              ) : (
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 28 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <rect x="4" y="3" width="14" height="22" rx="2.5" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M8 9H14M8 13.5H14M8 18H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <path d="M21 6L24.5 9.5L16.5 17.5L13 17.5L13 14L21 6Z" fill="#F59E0B" />
                </svg>
              )}
            </div>
            <div>
              <div className="brand-name">
                {settings.business_name || 'Papelería Gladymar S.A.S.'}
              </div>
              <div className="brand-location">
                <MapPin size={12} />
                <span>Cúcuta, Colombia</span>
              </div>
            </div>
          </button>

          {/* Prominent Side-by-Side Mode Switcher: DETAL & MAYORISTA (Sin RUT) */}
          <div
            className="mode-toggle-group"
            role="group"
            aria-label="Modalidad de compra"
            id="pricing-mode-switcher"
          >
            <button
              type="button"
              id="btn-mode-detal"
              className={`mode-btn ${pricingMode === 'detal' ? 'active-detal' : ''}`}
              onClick={() => onChangePricingMode('detal')}
              aria-pressed={pricingMode === 'detal'}
            >
              <Store size={14} />
              <span>DETAL</span>
            </button>
            <button
              type="button"
              id="btn-mode-mayorista"
              className={`mode-btn ${pricingMode === 'mayorista' ? 'active-mayorista' : ''}`}
              onClick={() => onChangePricingMode('mayorista')}
              aria-pressed={pricingMode === 'mayorista'}
            >
              <Tag size={14} />
              <span>MAYORISTA</span>
              <span className="mode-subtag">(Sin RUT)</span>
            </button>
          </div>

          {/* Dynamic Product Search */}
          <div className="header-search">
            <Search size={17} className="search-icon" />
            <input
              id="product-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar cuadernos, morrales, colores, oficina..."
              aria-label="Buscar productos"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Cart + Mobile Menu Trigger */}
          <div className="header-actions">
            <button
              type="button"
              id="open-cart-btn"
              className="cart-trigger"
              onClick={onOpenCart}
              aria-label={`Abrir carrito de compras con ${cartCount} ${cartCount === 1 ? 'artículo' : 'artículos'}`}
            >
              <ShoppingCart size={18} />
              <span className="cart-label">Carrito</span>
              <span className="cart-badge tabular" id="cart-item-count">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              id="mobile-menu-toggle"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Mostrar categorías"
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Six Categories Navigation */}
      <nav
        className={`category-nav-wrap ${mobileNavOpen ? '' : 'mobile-collapsed'}`}
        aria-label="Categorías de productos"
      >
        <div className="container">
          <div className="category-nav">
            <button
              type="button"
              id="cat-btn-todas"
              className={`cat-pill ${selectedCategory === 'todas' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('todas')}
            >
              Todos los productos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                id={`cat-btn-${cat.slug}`}
                className={`cat-pill ${selectedCategory === cat.slug ? 'active' : ''} ${
                  cat.slug === 'bonos-comfaoriente' ? 'cat-bono' : ''
                }`}
                onClick={() => handleCategoryClick(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
