import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Lock,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { formatCOP } from '../utils/format';

const EMPTY_PRODUCT = {
  sku: '',
  name: '',
  category_id: 1,
  description: '',
  image_url: '',
  retail_price: 0,
  wholesale_price: 0,
  wholesale_min_qty: 6,
  stock_qty: 0,
  is_available: true,
  is_demo: false,
  active: true,
};

export default function AdminPanel({ onBackToStore, onStoreDataUpdated }) {
  const [authStatus, setAuthStatus] = useState({ loading: true, adminConfigured: true, user: null });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [setupName, setSetupName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState('productos');
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Product editor state
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  // Help editor state
  const [helpDrafts, setHelpDrafts] = useState({});

  // Settings editor state
  const [settingsDraft, setSettingsDraft] = useState({});

  // Shipping zone form
  const [newZone, setNewZone] = useState({ name: '', fee: 8000, estimated_time: '', is_demo: false });

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      setAuthStatus({ loading: false, adminConfigured: data.adminConfigured, user: data.user });
      if (data.user) {
        loadOverview();
      }
    } catch {
      setAuthStatus({ loading: false, adminConfigured: true, user: null });
    }
  };

  const loadOverview = async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview');
      if (!res.ok) throw new Error('No se pudo cargar el panel administrativo.');
      const data = await res.json();
      setOverview(data);

      const drafts = {};
      for (const a of data.helpArticles || []) {
        drafts[a.slug] = { ...a };
      }
      setHelpDrafts(drafts);
      setSettingsDraft({ ...(data.settings || {}) });
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = authStatus.adminConfigured ? '/api/auth/login' : '/api/auth/setup';
      const payload = authStatus.adminConfigured
        ? { email: loginEmail, password: loginPassword }
        : { email: loginEmail, fullName: setupName, password: loginPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error de autenticación.');

      setAuthStatus({ loading: false, adminConfigured: true, user: data.user });
      setLoginPassword('');
      await loadOverview();
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthStatus((prev) => ({ ...prev, user: null }));
    setOverview(null);
  };

  const handleImageUpload = async (file, onUrl) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await fetch('/api/admin/upload-image', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error subiendo imagen.');
      onUrl(data.url);
      notify('success', 'Imagen cargada correctamente.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const isEdit = Boolean(editingProductId);
      const url = isEdit ? `/api/admin/products/${editingProductId}` : '/api/admin/products';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error guardando producto.');

      notify('success', isEdit ? 'Producto actualizado.' : 'Producto creado correctamente.');
      setEditingProductId(null);
      setProductForm({ ...EMPTY_PRODUCT, category_id: overview?.categories?.[0]?.id || 1 });
      await loadOverview();
      onStoreDataUpdated();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('¿Eliminar este producto del catálogo?')) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Producto eliminado.');
      await loadOverview();
      onStoreDataUpdated();
    }
  };

  const handleUpdateQuoteStatus = async (id, status) => {
    const res = await fetch(`/api/admin/quotes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify('success', 'Estado de cotización actualizado.');
      await loadOverview();
    }
  };

  const handleUpdateOrderStatus = async (id, status) => {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify('success', 'Estado de pedido actualizado.');
      await loadOverview();
    }
  };

  const handleSaveHelp = async (slug) => {
    const draft = helpDrafts[slug];
    const res = await fetch(`/api/admin/help/${slug}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      notify('success', `Contenido "${draft.title}" publicado en la tienda.`);
      await loadOverview();
      onStoreDataUpdated();
    }
  };

  const handleAddZone = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/shipping-zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newZone),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('error', data.error || 'No se pudo crear la zona.');
      return;
    }
    setNewZone({ name: '', fee: 8000, estimated_time: '', is_demo: false });
    notify('success', 'Zona de envío agregada.');
    await loadOverview();
    onStoreDataUpdated();
  };

  const handleDeleteZone = async (id) => {
    const res = await fetch(`/api/admin/shipping-zones/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Zona eliminada.');
      await loadOverview();
      onStoreDataUpdated();
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      notify('success', 'Configuración comercial guardada y publicada.');
      await loadOverview();
      onStoreDataUpdated();
    }
  };

  return (
    <div className="admin-shell" id="admin-panel">
      <div className="admin-topbar">
        <div className="container admin-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Lock size={20} color="#f59e0b" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
                Panel Administrativo — Papelería Gladymar S.A.S.
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                Gestión de catálogo, precios detal/mayorista, inventario, cotizaciones y pedidos
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              id="admin-back-store-btn"
              className="admin-access-btn"
              onClick={onBackToStore}
            >
              <ArrowLeft size={14} />
              <span>Volver a la tienda</span>
            </button>
            {authStatus.user && (
              <button type="button" className="admin-access-btn" onClick={handleLogout}>
                <LogOut size={14} />
                <span>Cerrar sesión ({authStatus.user.email})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 28 }}>
        {authStatus.loading ? (
          <div className="admin-card">Verificando sesión administrativa...</div>
        ) : !authStatus.user ? (
          <div className="admin-card" style={{ maxWidth: 460, margin: '28px auto' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: 6 }}>
              {authStatus.adminConfigured
                ? 'Iniciar sesión administrativa'
                : 'Configuración inicial de administrador'}
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
              {authStatus.adminConfigured
                ? 'Ingresa con tu cuenta de administrador autorizada.'
                : 'Aún no existe una cuenta administrativa registrada. Crea las credenciales del propietario de forma segura (no hay contraseñas expuestas en el código).'}
            </p>

            {authError && (
              <div className="alert-box alert-error">
                <AlertCircle size={16} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit}>
              {!authStatus.adminConfigured && (
                <div className="form-field">
                  <label htmlFor="admin-setup-name">Nombre del administrador</label>
                  <input
                    id="admin-setup-name"
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Ej. Administración Gladymar"
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="admin-email">Correo electrónico</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@papeleriagladymar.com"
                />
              </div>

              <div className="form-field">
                <label htmlFor="admin-password">Contraseña (mínimo 8 caracteres)</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={8}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                id="admin-auth-submit"
                className="btn-primary btn-full"
                disabled={authBusy}
              >
                {authBusy
                  ? 'Procesando...'
                  : authStatus.adminConfigured
                  ? 'Ingresar al panel'
                  : 'Crear cuenta administrativa'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {feedback && (
              <div className={`alert-box ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="admin-tabs">
              <button
                type="button"
                className={`admin-tab ${activeTab === 'productos' ? 'active' : ''}`}
                onClick={() => setActiveTab('productos')}
              >
                <Package size={15} />
                <span>Productos e Inventario ({overview?.products?.length || 0})</span>
              </button>
              <button
                type="button"
                className={`admin-tab ${activeTab === 'cotizaciones' ? 'active' : ''}`}
                onClick={() => setActiveTab('cotizaciones')}
              >
                <ClipboardList size={15} />
                <span>Cotizaciones ({overview?.quotes?.length || 0})</span>
              </button>
              <button
                type="button"
                className={`admin-tab ${activeTab === 'pedidos' ? 'active' : ''}`}
                onClick={() => setActiveTab('pedidos')}
              >
                <ShoppingBag size={15} />
                <span>Pedidos ({overview?.orders?.length || 0})</span>
              </button>
              <button
                type="button"
                className={`admin-tab ${activeTab === 'ayuda' ? 'active' : ''}`}
                onClick={() => setActiveTab('ayuda')}
              >
                <FileText size={15} />
                <span>Centro de Ayuda y Bonos</span>
              </button>
              <button
                type="button"
                className={`admin-tab ${activeTab === 'envios' ? 'active' : ''}`}
                onClick={() => setActiveTab('envios')}
              >
                <Truck size={15} />
                <span>Zonas de Envío</span>
              </button>
              <button
                type="button"
                className={`admin-tab ${activeTab === 'config' ? 'active' : ''}`}
                onClick={() => setActiveTab('config')}
              >
                <Settings size={15} />
                <span>Configuración y Contacto</span>
              </button>
            </div>

            {loadingOverview || !overview ? (
              <div className="admin-card">Cargando información administrativa...</div>
            ) : (
              <>
                {/* TAB 1: PRODUCTOS E INVENTARIO */}
                {activeTab === 'productos' && (
                  <>
                    <div className="admin-card">
                      <h3 style={{ marginBottom: 14 }}>
                        {editingProductId ? 'Editar producto' : 'Agregar nuevo producto'}
                      </h3>
                      <form onSubmit={handleSaveProduct}>
                        <div className="form-grid">
                          <div className="form-field">
                            <label>Nombre del producto *</label>
                            <input
                              type="text"
                              required
                              value={productForm.name}
                              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                            />
                          </div>
                          <div className="form-field">
                            <label>Categoría *</label>
                            <select
                              value={productForm.category_id}
                              onChange={(e) =>
                                setProductForm({ ...productForm, category_id: Number(e.target.value) })
                              }
                            >
                              {overview.categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="form-grid">
                          <div className="form-field">
                            <label>Precio al Detal (COP)</label>
                            <input
                              type="number"
                              min={0}
                              value={productForm.retail_price}
                              onChange={(e) =>
                                setProductForm({ ...productForm, retail_price: Number(e.target.value) })
                              }
                            />
                          </div>
                          <div className="form-field">
                            <label>Precio Mayorista (COP)</label>
                            <input
                              type="number"
                              min={0}
                              value={productForm.wholesale_price}
                              onChange={(e) =>
                                setProductForm({
                                  ...productForm,
                                  wholesale_price: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                        </div>

                        <div className="form-grid">
                          <div className="form-field">
                            <label>Cantidad mínima mayorista</label>
                            <input
                              type="number"
                              min={1}
                              value={productForm.wholesale_min_qty}
                              onChange={(e) =>
                                setProductForm({
                                  ...productForm,
                                  wholesale_min_qty: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                          <div className="form-field">
                            <label>Stock en inventario</label>
                            <input
                              type="number"
                              min={0}
                              value={productForm.stock_qty}
                              onChange={(e) =>
                                setProductForm({ ...productForm, stock_qty: Number(e.target.value) })
                              }
                            />
                          </div>
                        </div>

                        <div className="form-field">
                          <label>Descripción</label>
                          <textarea
                            rows={2}
                            value={productForm.description}
                            onChange={(e) =>
                              setProductForm({ ...productForm, description: e.target.value })
                            }
                          />
                        </div>

                        <div className="form-grid">
                          <div className="form-field">
                            <label>URL de fotografía o subir archivo</label>
                            <input
                              type="text"
                              value={productForm.image_url}
                              onChange={(e) =>
                                setProductForm({ ...productForm, image_url: e.target.value })
                              }
                              placeholder="/images/cuaderno.jpg"
                            />
                          </div>
                          <div className="form-field">
                            <label>Subir fotografía (JPG/PNG/WEBP)</label>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], (url) =>
                                  setProductForm((prev) => ({ ...prev, image_url: url }))
                                )
                              }
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 14, fontSize: '0.86rem' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(productForm.is_available)}
                              onChange={(e) =>
                                setProductForm({ ...productForm, is_available: e.target.checked })
                              }
                            />
                            Disponible para venta
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(productForm.is_demo)}
                              onChange={(e) =>
                                setProductForm({ ...productForm, is_demo: e.target.checked })
                              }
                            />
                            Marcar como dato de demostración
                          </label>
                        </div>

                        <div style={{ display: 'flex', gap: 10 }}>
                          <button type="submit" className="btn-primary">
                            <Save size={15} />
                            <span>{editingProductId ? 'Guardar cambios' : 'Crear producto'}</span>
                          </button>
                          {editingProductId && (
                            <button
                              type="button"
                              className="btn-secondary-outline"
                              onClick={() => {
                                setEditingProductId(null);
                                setProductForm(EMPTY_PRODUCT);
                              }}
                            >
                              Cancelar edición
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    <div className="admin-card">
                      <h3 style={{ marginBottom: 12 }}>Catálogo actual</h3>
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Producto</th>
                              <th>Categoría</th>
                              <th>Detal</th>
                              <th>Mayorista</th>
                              <th>Stock</th>
                              <th>Estado</th>
                              <th>Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.products.map((p) => (
                              <tr key={p.id}>
                                <td>
                                  <strong>{p.name}</strong>
                                  {Boolean(p.is_demo) && (
                                    <span className="status-chip amber" style={{ marginLeft: 6 }}>
                                      Demo
                                    </span>
                                  )}
                                </td>
                                <td>{p.category_name}</td>
                                <td className="tabular">{formatCOP(p.retail_price)}</td>
                                <td className="tabular">
                                  {formatCOP(p.wholesale_price)} (mín. {p.wholesale_min_qty})
                                </td>
                                <td className="tabular">{p.stock_qty}</td>
                                <td>
                                  <span className={`status-chip ${p.is_available ? 'green' : ''}`}>
                                    {p.is_available ? 'Disponible' : 'Agotado'}
                                  </span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: 6 }}>
                                    <button
                                      type="button"
                                      className="btn-secondary-outline"
                                      style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                                      onClick={() => {
                                        setEditingProductId(p.id);
                                        setProductForm({
                                          sku: p.sku || '',
                                          name: p.name,
                                          category_id: p.category_id,
                                          description: p.description || '',
                                          image_url: p.image_url || '',
                                          retail_price: p.retail_price,
                                          wholesale_price: p.wholesale_price,
                                          wholesale_min_qty: p.wholesale_min_qty,
                                          stock_qty: p.stock_qty,
                                          is_available: Boolean(p.is_available),
                                          is_demo: Boolean(p.is_demo),
                                          active: Boolean(p.active),
                                        });
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                      }}
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-secondary-outline"
                                      style={{ padding: '5px 8px', color: '#b91c1c' }}
                                      onClick={() => handleDeleteProduct(p.id)}
                                      aria-label="Eliminar producto"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {/* TAB 2: COTIZACIONES */}
                {activeTab === 'cotizaciones' && (
                  <div className="admin-card">
                    <h3 style={{ marginBottom: 14 }}>Solicitudes de cotización y listas escolares</h3>
                    {overview.quotes.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>Aún no se han recibido cotizaciones.</p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Radicado</th>
                              <th>Cliente / Contacto</th>
                              <th>Tipo</th>
                              <th>Adjunto</th>
                              <th>Notas</th>
                              <th>Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.quotes.map((q) => (
                              <tr key={q.id}>
                                <td>
                                  <strong>{q.reference_code}</strong>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                    {q.created_at}
                                  </div>
                                </td>
                                <td>
                                  <div><strong>{q.customer_name}</strong></div>
                                  <div>{q.contact_phone}</div>
                                  {q.contact_email && <div>{q.contact_email}</div>}
                                </td>
                                <td>{q.quote_type}</td>
                                <td>
                                  {q.attachment_filename ? (
                                    <a
                                      href={`/api/admin/quotes/${q.id}/attachment`}
                                      className="btn-secondary-outline"
                                      style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                                    >
                                      <Download size={13} />
                                      <span>{q.attachment_original_name || 'Descargar'}</span>
                                    </a>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)' }}>Sin archivo</span>
                                  )}
                                </td>
                                <td style={{ maxWidth: 260 }}>{q.notes || '—'}</td>
                                <td>
                                  <select
                                    value={q.status}
                                    onChange={(e) => handleUpdateQuoteStatus(q.id, e.target.value)}
                                  >
                                    <option value="nueva">Nueva</option>
                                    <option value="en_revision">En revisión</option>
                                    <option value="cotizada">Cotizada</option>
                                    <option value="cerrada">Cerrada</option>
                                  </select>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: PEDIDOS */}
                {activeTab === 'pedidos' && (
                  <div className="admin-card">
                    <h3 style={{ marginBottom: 14 }}>Pedidos registrados</h3>
                    {overview.orders.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>Aún no hay pedidos registrados.</p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Código</th>
                              <th>Cliente</th>
                              <th>Modalidad / Entrega</th>
                              <th>Productos</th>
                              <th>Pago / Total</th>
                              <th>Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.orders.map((o) => (
                              <tr key={o.id}>
                                <td>
                                  <strong>{o.order_code}</strong>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                    {o.created_at}
                                  </div>
                                </td>
                                <td>
                                  <div><strong>{o.customer_name}</strong></div>
                                  <div>{o.customer_phone}</div>
                                </td>
                                <td>
                                  <span className="status-chip">{o.pricing_mode.toUpperCase()}</span>
                                  <div style={{ marginTop: 4 }}>{o.shipping_zone_name}</div>
                                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                    {o.delivery_address}
                                  </div>
                                </td>
                                <td>
                                  {o.items?.map((it) => (
                                    <div key={it.id}>
                                      {it.quantity}× {it.product_name} ({formatCOP(it.line_total)})
                                    </div>
                                  ))}
                                </td>
                                <td>
                                  <div><strong>{formatCOP(o.total)}</strong></div>
                                  <div style={{ fontSize: '0.76rem' }}>
                                    {o.payment_method} ({o.payment_status})
                                  </div>
                                </td>
                                <td>
                                  <select
                                    value={o.status}
                                    onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                  >
                                    <option value="pendiente">Pendiente</option>
                                    <option value="confirmado">Confirmado</option>
                                    <option value="listo_recoger">Listo para recoger</option>
                                    <option value="en_camino">En camino</option>
                                    <option value="entregado">Entregado</option>
                                    <option value="cancelado">Cancelado</option>
                                  </select>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: CENTRO DE AYUDA Y BONOS */}
                {activeTab === 'ayuda' && (
                  <div>
                    {Object.values(helpDrafts).map((art) => (
                      <div key={art.slug} className="admin-card">
                        <h3 style={{ marginBottom: 10 }}>{art.title}</h3>
                        <div className="form-field">
                          <label>Título</label>
                          <input
                            type="text"
                            value={art.title}
                            onChange={(e) =>
                              setHelpDrafts((prev) => ({
                                ...prev,
                                [art.slug]: { ...prev[art.slug], title: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="form-field">
                          <label>Resumen en tarjeta</label>
                          <input
                            type="text"
                            value={art.summary}
                            onChange={(e) =>
                              setHelpDrafts((prev) => ({
                                ...prev,
                                [art.slug]: { ...prev[art.slug], summary: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="form-field">
                          <label>Contenido detallado (usa ## para subtítulos y - para listas)</label>
                          <textarea
                            rows={7}
                            value={art.body}
                            onChange={(e) =>
                              setHelpDrafts((prev) => ({
                                ...prev,
                                [art.slug]: { ...prev[art.slug], body: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleSaveHelp(art.slug)}
                        >
                          <Save size={15} />
                          <span>Publicar cambios</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 5: ZONAS DE ENVÍO */}
                {activeTab === 'envios' && (
                  <>
                    <div className="admin-card">
                      <h3 style={{ marginBottom: 12 }}>Agregar zona de envío</h3>
                      <form onSubmit={handleAddZone} className="form-grid">
                        <div className="form-field">
                          <label>Nombre de la zona *</label>
                          <input
                            type="text"
                            required
                            value={newZone.name}
                            onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
                            placeholder="Ej. Caobos / Quinta Oriental"
                          />
                        </div>
                        <div className="form-field">
                          <label>Tarifa (COP) *</label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={newZone.fee}
                            onChange={(e) => setNewZone({ ...newZone, fee: Number(e.target.value) })}
                          />
                        </div>
                        <div className="form-field">
                          <label>Tiempo estimado</label>
                          <input
                            type="text"
                            value={newZone.estimated_time}
                            onChange={(e) =>
                              setNewZone({ ...newZone, estimated_time: e.target.value })
                            }
                            placeholder="Ej. Mismo día hábil"
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 12 }}>
                          <button type="submit" className="btn-primary">
                            <Plus size={15} />
                            <span>Agregar zona</span>
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="admin-card">
                      <h3 style={{ marginBottom: 12 }}>Zonas configuradas</h3>
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Zona</th>
                              <th>Tarifa</th>
                              <th>Tiempo estimado</th>
                              <th>Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.shippingZones.map((z) => (
                              <tr key={z.id}>
                                <td><strong>{z.name}</strong></td>
                                <td className="tabular">{formatCOP(z.fee)}</td>
                                <td>{z.estimated_time}</td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn-secondary-outline"
                                    style={{ padding: '5px 8px', color: '#b91c1c' }}
                                    onClick={() => handleDeleteZone(z.id)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {/* TAB 6: CONFIGURACIÓN Y CONTACTO */}
                {activeTab === 'config' && (
                  <div className="admin-card">
                    <h3 style={{ marginBottom: 14 }}>Información de contacto, canales e integraciones</h3>
                    <form onSubmit={handleSaveSettings}>
                      <div className="form-grid">
                        <div className="form-field">
                          <label>Nombre comercial</label>
                          <input
                            type="text"
                            value={settingsDraft.business_name || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, business_name: e.target.value })
                            }
                          />
                        </div>
                        <div className="form-field">
                          <label>Dirección física</label>
                          <input
                            type="text"
                            value={settingsDraft.address || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, address: e.target.value })
                            }
                          />
                        </div>
                        <div className="form-field">
                          <label>Horarios de atención</label>
                          <input
                            type="text"
                            value={settingsDraft.hours || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, hours: e.target.value })
                            }
                            placeholder="Ej. Lunes a sábado 8:00 a.m. - 6:00 p.m."
                          />
                        </div>
                        <div className="form-field">
                          <label>Teléfono de contacto</label>
                          <input
                            type="text"
                            value={settingsDraft.phone || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                            }
                            placeholder="Número oficial de la papelería"
                          />
                        </div>
                        <div className="form-field">
                          <label>WhatsApp oficial (solo dígitos, con o sin 57)</label>
                          <input
                            type="text"
                            value={settingsDraft.whatsapp_number || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, whatsapp_number: e.target.value })
                            }
                            placeholder="Ej. 573001234567"
                          />
                        </div>
                        <div className="form-field">
                          <label>Modo de inventario</label>
                          <select
                            value={settingsDraft.inventory_sync_mode || 'demo'}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                inventory_sync_mode: e.target.value,
                              })
                            }
                          >
                            <option value="demo">Demostración (sin conexión ERP en vivo)</option>
                            <option value="live">Inventario real conectado</option>
                          </select>
                        </div>
                        <div className="form-field">
                          <label>URL de Facebook</label>
                          <input
                            type="url"
                            value={settingsDraft.facebook_url || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, facebook_url: e.target.value })
                            }
                            placeholder="https://facebook.com/..."
                          />
                        </div>
                        <div className="form-field">
                          <label>URL de Instagram</label>
                          <input
                            type="url"
                            value={settingsDraft.instagram_url || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, instagram_url: e.target.value })
                            }
                            placeholder="https://instagram.com/..."
                          />
                        </div>
                        <div className="form-field">
                          <label>Mensaje de entregas a domicilio</label>
                          <input
                            type="text"
                            value={settingsDraft.delivery_headline || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                delivery_headline: e.target.value,
                              })
                            }
                            placeholder="Entrega el mismo día en Cúcuta y envíos a frontera"
                          />
                        </div>
                        <div className="form-field">
                          <label>Mensaje de métodos de pago</label>
                          <input
                            type="text"
                            value={settingsDraft.payment_headline || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                payment_headline: e.target.value,
                              })
                            }
                            placeholder="Paga fácil y seguro desde tu celular sin hacer fila"
                          />
                        </div>
                      </div>

                      <div className="form-field">
                        <label>Subir logotipo oficial de la empresa</label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            handleImageUpload(e.target.files?.[0], (url) =>
                              setSettingsDraft((prev) => ({ ...prev, logo_url: url }))
                            )
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label>Políticas de privacidad</label>
                        <textarea
                          rows={3}
                          value={settingsDraft.privacy_policy || ''}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, privacy_policy: e.target.value })
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label>Términos y condiciones</label>
                        <textarea
                          rows={3}
                          value={settingsDraft.terms_conditions || ''}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, terms_conditions: e.target.value })
                          }
                        />
                      </div>

                      <button type="submit" className="btn-primary">
                        <Save size={15} />
                        <span>Guardar configuración</span>
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
