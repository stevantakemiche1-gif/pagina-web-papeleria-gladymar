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
                <span className="status-chip">Tarifas por zona configurables</span>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 12 }}>
              Consulta el costo estimado de envío por zona antes de confirmar tu pedido en el
              carrito.
            </p>

            {shippingZones.length > 0 ? (
              <>
                <div className="form-field" style={{ marginBottom: 8 }}>
                  <label htmlFor="preview-shipping-zone">Consulta tu zona en Cúcuta</label>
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
              <div className="alert-box alert-info" style={{ marginBottom: 0 }}>
                <Info size={16} />
                <span>Zonas y tarifas de domicilio pendientes de configuración administrativa.</span>
              </div>
            )}
          </div>
        </div>

        {/* Métodos de pago */}
        <div className="payments-panel" id="metodos-de-pago">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CreditCard size={20} color="#102a43" />
              <h3 style={{ fontSize: '1.12rem' }}>Métodos de pago habilitados</h3>
            </div>
            <span className="status-chip amber">
              Pasarelas preparadas para credenciales oficiales
            </span>
          </div>

          <div className="payments-grid">
            {PAYMENT_METHODS.map((pm) => (
              <div
                key={pm.id}
                className="payment-tile"
                style={{ backgroundColor: pm.bg }}
                title={pm.note}
              >
                <div className="payment-name" style={{ color: pm.color }}>
                  {pm.name}
                </div>
                <div className="payment-badge">{pm.badge}</div>
              </div>
            ))}
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 14 }}>
            Los pagos en línea con Nequi, Daviplata, PSE y Tarjetas quedan arquitectónicamente
            preparados para conectar las llaves oficiales del proveedor (Wompi, PayU o ePayco). El
            sistema nunca simula transacciones aprobadas.
          </p>
        </div>
      </div>
    </section>
  );
}
