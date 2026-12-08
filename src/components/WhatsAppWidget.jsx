import React, { useState } from 'react';
import { ChevronRight, Copy, Check, MessageCircle, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/format';

const WHATSAPP_OPTIONS = [
  {
    id: 'lista-escolar',
    label: 'Cotizar lista escolar',
    message: 'Hola Papelería Gladymar S.A.S., quiero cotizar una lista escolar (sin RUT ni cédula).',
  },
  {
    id: 'pedido-mayorista',
    label: 'Cotizar pedido mayorista',
    message: 'Hola Papelería Gladymar S.A.S., deseo cotizar un pedido mayorista sin RUT.',
  },
  {
    id: 'consultar-productos',
    label: 'Consultar productos',
    message: 'Hola Papelería Gladymar S.A.S., quiero consultar información sobre productos del catálogo.',
  },
  {
    id: 'consultar-disponibilidad',
    label: 'Consultar disponibilidad',
    message: 'Hola Papelería Gladymar S.A.S., quiero verificar disponibilidad de unos artículos.',
  },
  {
    id: 'hablar-asesor',
    label: 'Hablar con un asesor',
    message: 'Hola Papelería Gladymar S.A.S., necesito hablar con un asesor comercial.',
  },
];

export default function WhatsAppWidget({ whatsappNumber, onGoToQuoter }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleOptionClick = (opt) => {
    const url = buildWhatsAppUrl(whatsappNumber, opt.message);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      setOpen(false);
      setNotice(null);
      return;
    }

    // Do not invent a WhatsApp number; explain clearly and offer copy or web quoter
    setNotice(opt);
    setCopied(false);
  };

  const handleCopyMessage = async () => {
    if (!notice) return;
    try {
      await navigator.clipboard.writeText(notice.message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="whatsapp-widget" id="whatsapp-widget">
      {open && (
        <div className="whatsapp-menu" role="dialog" aria-label="Opciones de WhatsApp">
          <div className="whatsapp-menu-head">
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>WhatsApp Gladymar</div>
              <div style={{ fontSize: '0.73rem', opacity: 0.9 }}>
                Cotiza rápido · Sin exigir cédula ni RUT
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setNotice(null);
              }}
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: 'none',
                color: '#ffffff',
                width: 28,
                height: 28,
                borderRadius: 7,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Cerrar menú de WhatsApp"
            >
              <X size={15} />
            </button>
          </div>

          <div className="whatsapp-menu-body">
            {WHATSAPP_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                id={`wa-opt-${opt.id}`}
                className="whatsapp-option"
                onClick={() => handleOptionClick(opt)}
              >
                <span>{opt.label}</span>
                <ChevronRight size={15} color="#64748b" />
              </button>
            ))}

            {notice && (
              <div
                className="alert-box alert-warning"
                style={{ marginTop: 6, marginBottom: 0, flexDirection: 'column', gap: 8 }}
              >
                <div style={{ fontSize: '0.78rem' }}>
                  <strong>Número oficial pendiente:</strong> El administrador aún no ha configurado el
                  número oficial de WhatsApp en el Panel Administrativo.
                </div>
                <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                  <button
                    type="button"
                    className="btn-secondary-outline"
                    style={{ flex: 1, padding: '6px 8px', fontSize: '0.75rem', justifyContent: 'center' }}
                    onClick={handleCopyMessage}
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? 'Copiado' : 'Copiar mensaje'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ flex: 1, padding: '6px 8px', fontSize: '0.75rem' }}
                    onClick={() => {
                      setOpen(false);
                      setNotice(null);
                      onGoToQuoter();
                    }}
                  >
                    Usar cotizador
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        id="whatsapp-fab-btn"
        className="whatsapp-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Abrir opciones de WhatsApp"
        aria-expanded={open}
        title="Atención por WhatsApp"
      >
        {open ? <X size={24} /> : <MessageCircle size={26} />}
      </button>
    </div>
  );
}
