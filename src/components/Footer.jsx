import React from 'react';
import {
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/format';

export default function Footer({ settings, onOpenLegalModal, onOpenAdmin }) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    'Hola Papelería Gladymar S.A.S., deseo recibir información.'
  );

  return (
    <footer className="site-footer" id="pie-de-pagina">
      <div className="container">
        <div className="footer-grid">
          {/* Column 1: Business Identity */}
          <div>
            <div className="footer-brand">
              {settings.business_name || 'Papelería Gladymar S.A.S.'}
            </div>
            <p style={{ fontSize: '0.86rem', color: '#cbd5e1', marginBottom: 14 }}>
              Papelería comercial, escolar, de oficina y arte en Cúcuta. Compras al detal y
              mayorista sin RUT.
            </p>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.86rem', color: '#ffffff' }}>
              <MapPin size={16} style={{ flexShrink: 0, marginTop: 3 }} />
              <span>{settings.address || 'Calle 8 # 7-58, Cúcuta, Colombia.'}</span>
            </div>
          </div>

          {/* Column 2: Horarios y Contacto */}
          <div>
            <div className="footer-heading">Atención y contacto</div>
            <ul className="footer-list">
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <Clock size={15} style={{ flexShrink: 0, marginTop: 3 }} />
                <div>
                  <div style={{ fontWeight: 600, color: '#e2e8f0' }}>Horarios de atención</div>
                  {settings.hours ? (
                    <span>{settings.hours}</span>
                  ) : (
                    <span className="footer-unconfigured">Configurable desde el administrador</span>
                  )}
                </div>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <Phone size={15} style={{ flexShrink: 0, marginTop: 3 }} />
                <div>
                  <div style={{ fontWeight: 600, color: '#e2e8f0' }}>Teléfono de contacto</div>
                  {settings.phone ? (
                    <a href={`tel:${settings.phone}`} className="footer-link-btn">
                      {settings.phone}
                    </a>
                  ) : (
                    <span className="footer-unconfigured">Configurable desde el administrador</span>
                  )}
                </div>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <MessageCircle size={15} style={{ flexShrink: 0, marginTop: 3 }} />
                <div>
                  <div style={{ fontWeight: 600, color: '#e2e8f0' }}>WhatsApp oficial</div>
                  {waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footer-link-btn"
                    >
                      <span>{settings.whatsapp_number}</span>
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span className="footer-unconfigured">Configurable desde el administrador</span>
                  )}
                </div>
              </li>
            </ul>
          </div>

          {/* Column 3: Redes Sociales */}
          <div>
            <div className="footer-heading">Redes sociales</div>
            <ul className="footer-list">
              <li>
                <div style={{ fontWeight: 600, color: '#e2e8f0', marginBottom: 2 }}>Facebook</div>
                {settings.facebook_url ? (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link-btn"
                  >
                    <span>Visitar página oficial</span>
                    <ExternalLink size={12} />
                  </a>
                ) : (
                  <span className="footer-unconfigured">Enlace configurable por administrador</span>
                )}
              </li>
              <li>
                <div style={{ fontWeight: 600, color: '#e2e8f0', marginBottom: 2 }}>Instagram</div>
                {settings.instagram_url ? (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link-btn"
                  >
                    <span>Visitar perfil oficial</span>
                    <ExternalLink size={12} />
                  </a>
                ) : (
                  <span className="footer-unconfigured">Enlace configurable por administrador</span>
                )}
              </li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div>
            <div className="footer-heading">Información legal</div>
            <ul className="footer-list">
              <li>
                <button
                  type="button"
                  id="footer-privacy-btn"
                  className="footer-link-btn"
                  onClick={() => onOpenLegalModal('privacy')}
                >
                  Políticas de privacidad
                </button>
              </li>
              <li>
                <button
                  type="button"
                  id="footer-terms-btn"
                  className="footer-link-btn"
                  onClick={() => onOpenLegalModal('terms')}
                >
                  Términos y condiciones
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            © {new Date().getFullYear()} {settings.business_name || 'Papelería Gladymar S.A.S.'} ·
            Calle 8 # 7-58, Cúcuta, Colombia.
          </div>

          <button
            type="button"
            id="open-admin-panel-btn"
            className="admin-access-btn"
            onClick={onOpenAdmin}
          >
            <Lock size={14} />
            <span>Panel Administrativo</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
