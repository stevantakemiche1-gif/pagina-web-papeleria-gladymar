import React, { useState } from 'react';
import {
  CreditCard,
  Info,
  MapPin,
  Store,
  Truck,
} from 'lucide-react';
import { formatCOP, PAYMENT_METHODS } from '../utils/format';

export default function DeliveryPayments({ shippingZones, settings }) {
  const [selectedZoneId, setSelectedZoneId] = useState(
    shippingZones[0]?.id ? String(shippingZones[0].id) : ''
  );

  const selectedZone =
    shippingZones.find((z) => String(z.id) === String(selectedZoneId)) || shippingZones[0];

  return (
    <section className="section-block alt-bg" id="entregas-pagos">
      <div className="container">
        <div className="section-header">
          <div>
            <h2>Entrega rápida y métodos de pago</h2>
            <p>
              Elige entre recogida ágil en nuestra sede principal o envío a domicilio en Cúcuta y
              área metropolitana.
            </p>
          </div>
        </div>

        <div className="delivery-grid">
          {/* Recogida rápida en tienda */}
          <div className="delivery-card" id="card-recogida-tienda">
            <div className="delivery-card-head">
              <div className="delivery-icon">
                <Store size={24} />
              </div>
              <div>
                <h3>Recogida rápida en tienda</h3>
                <span className="status-chip green">Sin costo adicional</span>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              «Compra en línea y recoge tu pedido sin hacer fila»
            </p>

            <div className="delivery-address-pill">
              <MapPin size={16} color="#1a56db" />
              <span>Dirección: {settings.address || 'Calle 8 # 7-58, Cúcuta'}</span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 12 }}>
              Preparamos tu pedido con anticipación para que solo pases a reclamarlo en el punto de
              entrega rápida.
            </p>
          </div>

          {/* Domicilio / Envío */}
          <div className="delivery-card" id="card-domicilio-envio">
            <div className="delivery-card-head">
              <div className="delivery-icon">
                <Truck size={24} />
              </div>
              <div>
                <h3>Domicilio / Envío</h3>
                <span className="status-chip">Cúcuta y área metropolitana</span>
              </div>
            </div>

            <p style={{ color: 'var(--navy-900)', fontWeight: 600, fontSize: '0.94rem', marginBottom: 10 }}>
              {settings.delivery_headline || 'Entrega el mismo día en Cúcuta y envíos a frontera'}
            </p>

            {shippingZones.length > 0 ? (
              <>
                <div className="form-field" style={{ marginBottom: 8 }}>
                  <label htmlFor="preview-shipping-zone">Consulta tu zona de entrega</label>
                  <select
                    id="preview-shipping-zone"
                    value={selectedZone ? String(selectedZone.id) : ''}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                  >
                    {shippingZones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedZone && (
                  <div className="zone-preview-row">
                    <div>
                      <strong>{selectedZone.name}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {selectedZone.estimated_time}
                      </div>
                    </div>
                    <strong className="tabular" style={{ color: 'var(--navy-900)', fontSize: '1rem' }}>
                      {formatCOP(selectedZone.fee)}
                    </strong>
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                Consulta el valor del domicilio según tu barrio al confirmar tu pedido.
              </p>
            )}
          </div>
        </div>

        {/* Métodos de pago */}
        <div className="payments-panel" id="metodos-de-pago">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CreditCard size={20} color="#102a43" />
              <h3 style={{ fontSize: '1.12rem' }}>Métodos de pago</h3>
            </div>
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--navy-800)' }}>
              {settings.payment_headline || 'Paga fácil y seguro desde tu celular sin hacer fila'}
            </span>
          </div>

          <div className="payments-grid">
            {PAYMENT_METHODS.map((pm) => (
              <div
                key={pm.id}
                className="payment-tile"
                style={{ backgroundColor: pm.bg }}
              >
                <div className="payment-name" style={{ color: pm.color }}>
                  {pm.name}
                </div>
                <div className="payment-badge">{pm.badge}</div>
              </div>
            ))}
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 14 }}>
            El pago se coordina al confirmar tu pedido con nuestro equipo comercial. No se realizan
            cobros automáticos en esta pantalla.
          </p>
        </div>
      </div>
    </section>
  );
}
