import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  FileUp,
  Send,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { formatFileSize } from '../utils/format';

export default function HeroQuoter({ onOpenBonoModal }) {
  const fileInputRef = useRef(null);
  const [quoteType, setQuoteType] = useState('lista_escolar');
  const [customerName, setCustomerName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const handleFileChange = (e) => {
    setError('');
    const selected = e.target.files?.[0];
    if (!selected) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(selected.type)) {
      setError('Formato no permitido. Sube una imagen (JPG, PNG, WEBP) o un archivo PDF.');
      e.target.value = '';
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError('El archivo supera el límite máximo de 10 MB.');
      e.target.value = '';
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    if (customerName.trim().length < 2) {
      setError('Ingresa tu nombre o el nombre de tu empresa.');
      return;
    }
    if (contactPhone.trim().length < 7) {
      setError('Ingresa un teléfono o WhatsApp válido para enviarte la cotización.');
      return;
    }
    if (!file && notes.trim().length < 5) {
      setError('Adjunta una foto/PDF de tu lista o escribe los productos que necesitas cotizar.');
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('quoteType', quoteType);
        formData.append('customerName', customerName.trim());
        formData.append('contactPhone', contactPhone.trim());
        formData.append('contactEmail', contactEmail.trim());
        formData.append('notes', notes.trim());
        formData.append('attachment', file);
        res = await fetch('/api/quotes', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quoteType,
            customerName: customerName.trim(),
            contactPhone: contactPhone.trim(),
            contactEmail: contactEmail.trim(),
            notes: notes.trim(),
          }),
        });
      }

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error('No se pudo procesar la respuesta del servidor. Intenta nuevamente.');
      }
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo enviar tu solicitud de cotización.');
      }

      setSuccess(data);
      setCustomerName('');
      setContactPhone('');
      setContactEmail('');
      setNotes('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="hero-section" id="inicio">
      <div className="container">
        <div className="hero-grid">
          {/* Left Column: Main Banner Copy & Bono CTA */}
          <div className="hero-copy">
            <div className="hero-kicker">
              Papelería Gladymar S.A.S. · Calle 8 # 7-58, Cúcuta
            </div>
            <h1 className="hero-title">
              Precios reales, stock en vivo y recogida sin fila
            </h1>
            <p className="hero-subtitle">
              Compra útiles escolares, papelería de oficina, arte y suministros al detal o al por
              mayor sin trámites innecesarios. Envía tu lista escolar o empresarial y recibe
              cotización rápida sin exigir RUT ni cédula.
            </p>

            <div className="hero-highlights">
              <div className="hero-highlight-item">
                <Store size={19} className="hero-highlight-icon" />
                <div>
                  <div className="hero-highlight-title">Recogida sin fila en tienda</div>
                  <div className="hero-highlight-desc">Calle 8 # 7-58, centro de Cúcuta</div>
                </div>
              </div>
              <div className="hero-highlight-item">
                <ShieldCheck size={19} className="hero-highlight-icon" />
                <div>
                  <div className="hero-highlight-title">Mayorista sin RUT</div>
                  <div className="hero-highlight-desc">Cotiza listas escolares y empresariales</div>
                </div>
              </div>
              <div className="hero-highlight-item">
                <ClipboardList size={19} className="hero-highlight-icon" />
                <div>
                  <div className="hero-highlight-title">Listas en foto o PDF</div>
                  <div className="hero-highlight-desc">Sube tu archivo en segundos</div>
                </div>
              </div>
              <div className="hero-highlight-item">
                <Clock size={19} className="hero-highlight-icon" />
                <div>
                  <div className="hero-highlight-title">Compra rápida</div>
                  <div className="hero-highlight-desc">Catálogo organizado por categorías</div>
                </div>
              </div>
            </div>

            <div className="hero-cta-row">
              <button
                type="button"
                id="btn-requisitos-bono"
                className="btn-comfaoriente"
                onClick={onOpenBonoModal}
              >
                <FileText size={18} />
                <span>REQUISITOS BONO COMFAORIENTE</span>
              </button>

              <a href="#catalogo" className="btn-secondary-outline" id="btn-explorar-catalogo">
                Explorar catálogo
              </a>
            </div>
          </div>

          {/* Right Column: Quick Quoter Module */}
          <div className="quoter-card" id="cotizador-rapido">
            <div className="quoter-header">
              <div>
                <h2>Cotizador rápido</h2>
                <p>Sube tu lista escolar o empresarial en foto o PDF.</p>
              </div>
              <span className="no-rut-tag">Sin RUT ni cédula</span>
            </div>

            {error && (
              <div className="alert-box alert-error" role="alert">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="alert-box alert-success" role="status" id="quote-success-banner">
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>¡Cotización enviada! Radicado: {success.referenceCode}</strong>
                  <div style={{ marginTop: 3 }}>{success.message}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="quote-type">Tipo de solicitud</label>
                <select
                  id="quote-type"
                  value={quoteType}
                  onChange={(e) => setQuoteType(e.target.value)}
                >
                  <option value="lista_escolar">Lista escolar (foto o PDF)</option>
                  <option value="pedido_empresarial">Lista de productos empresariales</option>
                  <option value="mayorista_sin_rut">Pedido mayorista (Sin RUT)</option>
                  <option value="otro">Otra cotización de papelería</option>
                </select>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="quote-name">Nombre o empresa *</label>
                  <input
                    id="quote-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. María Pérez o Colegio..."
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="quote-phone">Teléfono o WhatsApp *</label>
                  <input
                    id="quote-phone"
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Número para enviarte respuesta"
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="quote-email">Correo electrónico (opcional)</label>
                <input
                  id="quote-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                />
              </div>

              <div className="form-field">
                <label htmlFor="quote-file">Adjuntar lista (Foto JPG/PNG o PDF)</label>
                <input
                  ref={fileInputRef}
                  id="quote-file"
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <div
                  className="upload-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  <div className="upload-info">
                    <div className="upload-icon-box">
                      <FileUp size={18} />
                    </div>
                    <div>
                      <div className="upload-title">
                        {file ? file.name : 'Seleccionar foto o archivo PDF'}
                      </div>
                      <div className="upload-hint">
                        {file
                          ? formatFileSize(file.size)
                          : 'Listas escolares o empresariales · Máx. 10 MB'}
                      </div>
                    </div>
                  </div>
                  {file && (
                    <button
                      type="button"
                      className="icon-close-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Quitar archivo"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="quote-notes">Información adicional o productos</label>
                <textarea
                  id="quote-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Indica grado escolar, marcas preferidas, cantidades o si prefieres recogida en tienda..."
                />
              </div>

              <button
                type="submit"
                id="submit-quote-btn"
                className="btn-primary btn-full"
                disabled={submitting}
              >
                <Send size={16} />
                <span>{submitting ? 'Enviando solicitud...' : 'Enviar solicitud de cotización'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
