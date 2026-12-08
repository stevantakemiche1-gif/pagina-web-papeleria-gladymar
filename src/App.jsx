import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import HeroQuoter from './components/HeroQuoter';
import ProductCatalog from './components/ProductCatalog';
import DeliveryPayments from './components/DeliveryPayments';
import HelpCenter from './components/HelpCenter';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import WhatsAppWidget from './components/WhatsAppWidget';
import InfoModal from './components/InfoModal';
import AdminPanel from './components/AdminPanel';
import { FALLBACK_STOREFRONT } from './data/fallbackStorefront';

const CART_STORAGE_KEY = 'gladymar_cart_v1';
const MODE_STORAGE_KEY = 'gladymar_pricing_mode_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export default function App() {
  const [view, setView] = useState(() =>
    window.location.hash === '#admin' ? 'admin' : 'store'
  );
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState(FALLBACK_STOREFRONT.categories);
  const [products, setProducts] = useState(FALLBACK_STOREFRONT.products);
  const [shippingZones, setShippingZones] = useState(FALLBACK_STOREFRONT.shippingZones);
  const [helpArticles, setHelpArticles] = useState(FALLBACK_STOREFRONT.helpArticles);
  const [settings, setSettings] = useState(FALLBACK_STOREFRONT.settings);

  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [pricingMode, setPricingMode] = useState(() => {
    try {
      return localStorage.getItem(MODE_STORAGE_KEY) === 'mayorista' ? 'mayorista' : 'detal';
    } catch {
      return 'detal';
    }
  });

  const [cartItems, setCartItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [infoModal, setInfoModal] = useState(null);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/storefront`);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(`HTTP ${res.status} (${contentType || 'sin content-type'})`);
      }
      const data = await res.json();
      setCategories(data.categories?.length ? data.categories : FALLBACK_STOREFRONT.categories);
      setProducts(data.products?.length ? data.products : FALLBACK_STOREFRONT.products);
      setShippingZones(
        data.shippingZones?.length ? data.shippingZones : FALLBACK_STOREFRONT.shippingZones
      );
      setHelpArticles(
        data.helpArticles?.length ? data.helpArticles : FALLBACK_STOREFRONT.helpArticles
      );
      setSettings({ ...FALLBACK_STOREFRONT.settings, ...(data.settings || {}) });
    } catch (err) {
      // Mantiene registro técnico para diagnóstico en desarrollo/administración sin mostrar alertas rojas al visitante
      console.warn(
        '[Gladymar Storefront] Backend API no disponible; mostrando respaldo controlado:',
        err.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'store');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, pricingMode);
    } catch {
      // Ignore storage quota issues
    }
  }, [pricingMode]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'todas' || p.category_slug === selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category_name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const handleAddToCart = (product, quantity) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { productId: product.id, quantity }];
    });
  };

  const handleUpdateCartQty = (productId, nextQty) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i))
    );
  };

  const handleRemoveCartItem = (productId) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const openBonoModal = () => {
    const bonoArticle = helpArticles.find((a) => a.slug === 'bono-comfaoriente');
    if (bonoArticle) {
      setInfoModal({
        title: 'Requisitos Bono ComfaOriente',
        subtitle: 'Información administrable por Papelería Gladymar S.A.S.',
        body: bonoArticle.body,
        isConfigured: Boolean(bonoArticle.is_configured),
      });
    }
  };

  const openArticleModal = (article) => {
    setInfoModal({
      title: article.title,
      subtitle: 'Centro de Ayuda — Papelería Gladymar S.A.S.',
      body: article.body,
      isConfigured: Boolean(article.is_configured),
    });
  };

  const openLegalModal = (type) => {
    if (type === 'privacy') {
      setInfoModal({
        title: 'Políticas de Privacidad y Protección de Datos',
        subtitle: 'Papelería Gladymar S.A.S. — Cúcuta, Colombia',
        body: settings.privacy_policy || 'Pendiente de configuración por el administrador.',
        isConfigured: true,
      });
    } else {
      setInfoModal({
        title: 'Términos y Condiciones',
        subtitle: 'Papelería Gladymar S.A.S. — Cúcuta, Colombia',
        body: settings.terms_conditions || 'Pendiente de configuración por el administrador.',
        isConfigured: true,
      });
    }
  };

  const goToAdmin = () => {
    window.location.hash = '#admin';
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToStore = () => {
    window.location.hash = '';
    setView('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'admin') {
    return (
      <AdminPanel
        onBackToStore={goToStore}
        onStoreDataUpdated={loadStorefront}
      />
    );
  }

  return (
    <>
      <Header
        settings={settings}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        pricingMode={pricingMode}
        onChangePricingMode={setPricingMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onResetHome={() => {
          setSelectedCategory('todas');
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main>
        <HeroQuoter onOpenBonoModal={openBonoModal} />

        {loading ? (
          <section className="section-block">
            <div className="container">
              <div className="admin-card">Cargando catálogo de Papelería Gladymar S.A.S....</div>
            </div>
          </section>
        ) : (
          <ProductCatalog
            products={filteredProducts}
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            pricingMode={pricingMode}
            searchQuery={searchQuery}
            onClearFilters={() => {
              setSelectedCategory('todas');
              setSearchQuery('');
            }}
            onAddToCart={handleAddToCart}
            inventorySyncMode={settings.inventory_sync_mode || 'demo'}
          />
        )}

        <DeliveryPayments shippingZones={shippingZones} settings={settings} />

        <HelpCenter helpArticles={helpArticles} onOpenArticle={openArticleModal} />
      </main>

      <Footer
        settings={settings}
        onOpenLegalModal={openLegalModal}
        onOpenAdmin={goToAdmin}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        products={products}
        pricingMode={pricingMode}
        onChangePricingMode={setPricingMode}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
        shippingZones={shippingZones}
      />

      <WhatsAppWidget
        whatsappNumber={settings.whatsapp_number}
        onGoToQuoter={() => {
          const el = document.getElementById('cotizador-rapido');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
      />

      <InfoModal modalData={infoModal} onClose={() => setInfoModal(null)} />
    </>
  );
}
