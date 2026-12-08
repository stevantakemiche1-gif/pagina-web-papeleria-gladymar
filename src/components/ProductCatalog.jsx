import React, { useState } from 'react';
import {
  Check,
  Info,
  Minus,
  Package,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { formatCOP } from '../utils/format';

export default function ProductCatalog({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  pricingMode,
  searchQuery,
  onClearFilters,
  onAddToCart,
  inventorySyncMode,
}) {
  const [quantities, setQuantities] = useState({});
  const [justAddedId, setJustAddedId] = useState(null);

  const isLiveInventory = inventorySyncMode === 'live';

  const getQty = (productId) => quantities[productId] || 1;

  const setQty = (productId, nextQty) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(1, Math.min(999, nextQty)),
    }));
  };

  const handleAdd = (product) => {
    const qty = getQty(product.id);
    onAddToCart(product, qty);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1400);
  };

  const activeCategoryName =
    selectedCategory === 'todas'
      ? 'Catálogo de productos'
      : categories.find((c) => c.slug === selectedCategory)?.name || 'Catálogo';

  const hasDemoProducts = products.some((p) => p.is_demo);

  return (
    <section className="section-block" id="catalogo">
      <div className="container">
        <div className="section-header">
          <div>
            <h2>{activeCategoryName}</h2>
            <p>
              {pricingMode === 'mayorista'
                ? 'Visualizando precios mayoristas (Sin RUT). Recuerda cumplir la cantidad mínima por referencia.'
                : 'Visualizando precios al detal. También puedes consultar el valor mayorista en cada tarjeta.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="status-chip">
              {products.length} {products.length === 1 ? 'producto' : 'productos'}
            </span>
            {(selectedCategory !== 'todas' || searchQuery) && (
              <button
                type="button"
                className="btn-secondary-outline"
                style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                onClick={onClearFilters}
              >
                Ver todos
              </button>
            )}
          </div>
        </div>

        {/* Transparent Demo / Inventory Status Notice */}
        {(!isLiveInventory || hasDemoProducts) && (
          <div className="demo-notice" id="demo-catalog-notice">
            <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Datos de demostración:</strong> Los precios y la disponibilidad mostrados en
              los productos marcados como <em>Demo</em> son ejemplos para la interfaz y no
              constituyen precios comerciales verificados ni inventario sincronizado en vivo. El
              administrador puede actualizar precios, inventario y activar la integración real desde
              el Panel Administrativo.
            </div>
          </div>
        )}

        {products.length === 0 ? (
          <div className="admin-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <Package size={36} color="#64748b" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ marginBottom: 6 }}>No encontramos productos con ese filtro</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 16 }}>
              {selectedCategory === 'bonos-comfaoriente'
                ? 'Esta categoría está lista para que el administrador asigne productos elegibles con Bono ComfaOriente, o puedes consultar los requisitos del bono arriba.'
                : 'Prueba con otro término de búsqueda o selecciona otra categoría.'}
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onSelectCategory('todas');
                onClearFilters();
              }}
            >
              Mostrar todo el catálogo
            </button>
          </div>
        ) : (
          <div className="products-grid" id="products-grid">
            {products.map((product) => {
              const qty = getQty(product.id);
              const available = isLiveInventory
                ? Boolean(product.is_available && product.stock_qty > 0)
                : Boolean(product.is_available);
              const isAdded = justAddedId === product.id;

              return (
                <article
                  key={product.id}
                  className="product-card"
                  id={`product-card-${product.id}`}
                >
                  <div className="product-media">
                    <img
                      src={product.image_url || '/images/cuaderno.jpg'}
                      alt={product.name}
                      loading="lazy"
                    />
                    <div className="product-badges">
                      {available ? (
                        <span className="badge-available">DISPONIBLE</span>
                      ) : (
                        <span className="badge-unavailable">AGOTADO</span>
                      )}
                      {Boolean(product.is_demo) && (
                        <span className="badge-demo">Demo</span>
                      )}
                    </div>
                  </div>

                  <div className="product-body">
                    <div className="product-category">{product.category_name}</div>
                    <h3 className="product-name">{product.name}</h3>
                    <p className="product-desc">{product.description}</p>

                    <div className="pricing-box">
                      <div
                        className={`price-row ${pricingMode === 'detal' ? 'highlighted' : ''}`}
                      >
                        <span className="price-label">Precio al detal</span>
                        <span
                          className={`tabular ${
                            pricingMode === 'detal' ? 'price-value' : 'price-value-secondary'
                          }`}
                        >
                          {formatCOP(product.retail_price)}
                        </span>
                      </div>

                      <div
                        className={`price-row ${pricingMode === 'mayorista' ? 'highlighted' : ''}`}
                      >
                        <span className="price-label">
                          Al por mayor (mín. {product.wholesale_min_qty} uds)
                        </span>
                        <span
                          className={`tabular ${
                            pricingMode === 'mayorista' ? 'price-value' : 'price-value-secondary'
                          }`}
                        >
                          {formatCOP(product.wholesale_price)}
                        </span>
                      </div>

                      <div className="stock-meta">
                        {isLiveInventory
                          ? `Stock en inventario: ${product.stock_qty} unidades`
                          : 'Disponibilidad de demostración · Editable por administrador'}
                      </div>
                    </div>

                    <div className="product-controls">
                      <div className="qty-selector" aria-label={`Cantidad para ${product.name}`}>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => setQty(product.id, qty - 1)}
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="qty-value tabular">{qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => setQty(product.id, qty + 1)}
                          aria-label="Aumentar cantidad"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        id={`add-to-cart-${product.id}`}
                        className="add-cart-btn"
                        disabled={!available}
                        onClick={() => handleAdd(product)}
                      >
                        {isAdded ? (
                          <>
                            <Check size={16} />
                            <span>Agregado</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart size={15} />
                            <span>Agregar al carrito</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
