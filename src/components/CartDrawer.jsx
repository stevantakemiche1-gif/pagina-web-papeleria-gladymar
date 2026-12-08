import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { formatCOP, PAYMENT_METHODS } from '../utils/format';

export default function CartDrawer({
  open,
  onClose,
  cartItems,
  products,
  pricingMode,
  onChangePricingMode,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  shippingZones,
}) {
  const [deliveryMethod, setDeliveryMethod] = useState('recogida');
  const [shippingZoneId, setShippingZoneId] = useState(
    shippingZones[0]?.id ? String(shippingZones[0].id) : ''
  );
  const [paymentMethod, setPaymentMethod] = useState('contraentrega');
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  const enrichedItems = useMemo(() => {
    return cartItems
      .map((ci) => {
        const product = products.find((p) => p.id === ci.productId);
        if (!product) return null;
        const appliesWholesale =
          pricingMode === 'mayorista' && ci.quantity >= product.wholesale_min_qty;
        const unitPrice = appliesWholesale ? product.wholesale_price : product.retail_price;
        const missingForWholesale =
          pricingMode === 'mayorista' && ci.quantity < product.wholesale_min_qty
            ? product.wholesale_min_qty - ci.quantity
            : 0;
        return {
          ...ci,
          product,
          appliesWholesale,
          unitPrice,
          missingForWholesale,
          lineTotal: unitPrice * ci.quantity,
        };
      })
      .filter(Boolean);
  }, [cartItems, products, pricingMode]);

  const subtotal = enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const selectedZone =
    shippingZones.find((z) => String(z.id) === String(shippingZoneId)) || shippingZones[0];
  const shippingFee = deliveryMethod === 'domicilio' && selectedZone ? selectedZone.fee : 0;
  const total = subtotal + shippingFee;

  if (!open) return null;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (customerName.trim().length < 2) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setError('Ingresa un teléfono o WhatsApp válido.');
      return;
    }
    if (deliveryMethod === 'domicilio' && deliveryAddress.trim().length < 5) {
      setError('Ingresa la dirección completa para el domicilio.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pricingMode,
          deliveryMethod,
          shippingZoneId: deliveryMethod === 'domicilio' ? selectedZone?.id : null,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          deliveryAddress: deliveryAddress.trim(),
          paymentMethod,
          notes: notes.trim(),
          items: enrichedItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo registrar el pedido.');
      }

      setOrderConfirmation(data);
      onClearCart();
      setShowCheckout(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={onClose}
    >
      <div className="cart-drawer" onClick={(e) => e.stopPropagation()} id="cart-drawer">
        <div className="drawer-header">
          <div>
            <h3 style={{ fontSize: '1.12rem', fontWeight: 800 }}>Tu carrito de compras</h3>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Modalidad actual:{' '}
              <strong>{pricingMode === 'mayorista' ? 'Mayorista (Sin RUT)' : 'Al Detal'}</strong>
            </div>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Cerrar carrito"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Quick Mode Switch inside Cart */}
          <div
            className="mode-toggle-group"
            style={{ width: '100%', marginBottom: 16, justifyContent: 'stretch' }}
          >
            <button
              type="button"
              className={`mode-btn ${pricingMode === 'detal' ? 'active-detal' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => onChangePricingMode('detal')}
            >
              DETAL
            </button>
            <button
              type="button"
              className={`mode-btn ${pricingMode === 'mayorista' ? 'active-mayorista' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => onChangePricingMode('mayorista')}
            >
              MAYORISTA (Sin RUT)
            </button>
          </div>

          {orderConfirmation ? (
            <div className="alert-box alert-success" style={{ flexDirection: 'column', gap: 10 }} id="order-confirmation-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={20} />
                <strong>Pedido registrado: {orderConfirmation.orderCode}</strong>
              </div>
              <p style={{ fontSize: '0.84rem' }}>{orderConfirmation.message}</p>
              <div style={{ fontSize: '0.85rem', width: '100%', paddingTop: 6, borderTop: '1px solid #86efac' }}>
                <div>Subtotal: <strong className="tabular">{formatCOP(orderConfirmation.subtotal)}</strong></div>
                <div>Envío: <strong className="tabular">{formatCOP(orderConfirmation.shippingFee)}</strong></div>
                <div>Total estimado: <strong className="tabular">{formatCOP(orderConfirmation.total)}</strong></div>
              </div>
              <button
                type="button"
                className="btn-primary btn-full"
                onClick={() => {
                  setOrderConfirmation(null);
                  onClose();
                }}
              >
                Seguir comprando
              </button>
            </div>
          ) : enrichedItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '44px 12px', color: 'var(--text-muted)' }}>
              <ShoppingBag size={40} style={{ margin: '0 auto 12px', opacity: 0.45 }} />
              <div style={{ fontWeight: 700, color: 'var(--navy-900)', marginBottom: 4 }}>
                Tu carrito está vacío
              </div>
              <p style={{ fontSize: '0.86rem' }}>
                Agrega cuadernos, morrales, colores o suministros desde el catálogo.
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div>
                {enrichedItems.map((item) => (
                  <div key={item.productId} className="cart-item" id={`cart-item-${item.productId}`}>
                    <img
                      src={item.product.image_url || '/images/cuaderno.jpg'}
                      alt={item.product.name}
                      className="cart-item-img"
                    />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '0.92rem', color: 'var(--navy-900)' }}>
                          {item.product.name}
                        </strong>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId)}
                          style={{
                            border: 'none',
                            background: 'none',
                            color: 'var(--text-muted)',
                            padding: 2,
                          }}
                          aria-label={`Eliminar ${item.product.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {item.unitPrice > 0 ? `${formatCOP(item.unitPrice)} c/u` : 'Precio por confirmar'} ·{' '}
                        <span className={`status-chip ${item.appliesWholesale ? 'green' : ''}`}>
                          {item.appliesWholesale ? 'Precio mayorista' : 'Precio detal'}
                        </span>
                      </div>

                      {item.missingForWholesale > 0 && item.product.wholesale_price > 0 && (
                        <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: 4 }}>
                          Agrega {item.missingForWholesale} ud(s) más para activar precio mayorista (
                          {formatCOP(item.product.wholesale_price)} c/u).
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 8,
                        }}
                      >
                        <div className="qty-selector">
                          <button
                            type="button"
                            className="qty-btn"
                            style={{ width: 28, height: 30 }}
                            onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                            aria-label="Restar unidad"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="qty-value tabular" style={{ minWidth: 26, fontSize: '0.83rem' }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="qty-btn"
                            style={{ width: 28, height: 30 }}
                            onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                            aria-label="Sumar unidad"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <strong className="tabular" style={{ color: 'var(--navy-950)' }}>
                          {item.lineTotal > 0 ? formatCOP(item.lineTotal) : 'Por confirmar'}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery selector */}
              <div style={{ marginTop: 18 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8, color: 'var(--navy-900)' }}>
                  Modalidad de entrega
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={`mode-btn ${deliveryMethod === 'recogida' ? 'active-detal' : ''}`}
                    style={{
                      border: '1px solid var(--border-medium)',
                      justifyContent: 'center',
                      padding: '10px 8px',
                    }}
                    onClick={() => setDeliveryMethod('recogida')}
                  >
                    <Store size={15} />
                    <span>Recogida tienda</span>
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${deliveryMethod === 'domicilio' ? 'active-mayorista' : ''}`}
                    style={{
                      border: '1px solid var(--border-medium)',
                      justifyContent: 'center',
                      padding: '10px 8px',
                    }}
                    onClick={() => setDeliveryMethod('domicilio')}
                  >
                    <Truck size={15} />
                    <span>Domicilio</span>
                  </button>
                </div>

                {deliveryMethod === 'recogida' ? (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 8 }}>
                    Recogida sin fila en <strong>Calle 8 # 7-58, Cúcuta</strong> ($0 envío).
                  </div>
                ) : (
                  <div className="form-field" style={{ marginTop: 10 }}>
                    <label htmlFor="cart-shipping-zone">Zona de envío</label>
                    <select
                      id="cart-shipping-zone"
                      value={selectedZone ? String(selectedZone.id) : ''}
                      onChange={(e) => setShippingZoneId(e.target.value)}
                    >
                      {shippingZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} — {formatCOP(z.fee)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Checkout Form */}
              {showCheckout && (
                <form
                  onSubmit={handlePlaceOrder}
                  style={{
                    marginTop: 18,
                    paddingTop: 16,
                    borderTop: '1px solid var(--border-light)',
                  }}
                  noValidate
                >
                  <h4 style={{ fontSize: '0.95rem', marginBottom: 12 }}>
                    Datos para registrar tu pedido
                  </h4>

                  {error && (
                    <div className="alert-box alert-error">
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="form-field">
                    <label htmlFor="order-name">Nombre completo *</label>
                    <input
                      id="order-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Quien recibe o recoge el pedido"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-phone">Teléfono / WhatsApp *</label>
                    <input
                      id="order-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Para confirmar disponibilidad y entrega"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-email">Correo electrónico (opcional)</label>
                    <input
                      id="order-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                    />
                  </div>

                  {deliveryMethod === 'domicilio' && (
                    <div className="form-field">
                      <label htmlFor="order-address">Dirección de entrega en Cúcuta *</label>
                      <input
                        id="order-address"
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Barrio, calle, número y referencia"
                      />
                    </div>
                  )}

                  <div className="form-field">
                    <label htmlFor="order-payment">Método de pago preferido</label>
                    <select
                      id="order-payment"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm.id} value={pm.id}>
                          {pm.name} ({pm.badge})
                        </option>
                      ))}
                    </select>
                  </div>

                  {paymentMethod !== 'contraentrega' && (
                    <div className="alert-box alert-info" style={{ fontSize: '0.78rem' }}>
                      <span>
                        Al confirmar registramos tu pedido en estado <strong>Pendiente de pago</strong> y
                        nuestro equipo coordinará el pago contigo sin cobros automáticos en esta pantalla.
                      </span>
                    </div>
                  )}

                  <div className="form-field">
                    <label htmlFor="order-notes">Notas adicionales (opcional)</label>
                    <textarea
                      id="order-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej. Hora estimada de recogida o indicaciones..."
                    />
                  </div>

                  <button
                    type="submit"
                    id="confirm-order-btn"
                    className="btn-primary btn-full"
                    disabled={submitting}
                  >
                    {submitting ? 'Registrando pedido...' : `Registrar pedido (${formatCOP(total)})`}
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* Summary Footer */}
        {enrichedItems.length > 0 && !orderConfirmation && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 6 }}>
              <span>Subtotal ({enrichedItems.reduce((s, i) => s + i.quantity, 0)} artículos)</span>
              <strong className="tabular">{formatCOP(subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 10 }}>
              <span>{deliveryMethod === 'domicilio' ? 'Costo de envío estimado' : 'Recogida en tienda'}</span>
              <strong className="tabular">{formatCOP(shippingFee)}</strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.08rem',
                paddingTop: 10,
                borderTop: '1px solid var(--border-medium)',
                marginBottom: 12,
              }}
            >
              <strong>Total estimado</strong>
              <strong className="tabular" style={{ color: 'var(--navy-950)' }} id="cart-total-amount">
                {formatCOP(total)}
              </strong>
            </div>

            {!showCheckout && (
              <button
                type="button"
                id="proceed-checkout-btn"
                className="btn-primary btn-full"
                onClick={() => setShowCheckout(true)}
              >
                Continuar con el pedido
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
