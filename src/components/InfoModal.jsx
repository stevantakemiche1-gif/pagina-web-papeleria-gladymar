import React from 'react';
import { Info, X } from 'lucide-react';

function renderStructuredText(body = '') {
  const lines = body.split('\n');
  const elements = [];
  let listItems = [];
  let listType = null;

  const flushList = (keyPrefix) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      elements.push(
        <ol key={`${keyPrefix}-ol`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`${keyPrefix}-ul`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`l-${index}`);
      return;
    }
    if (line.startsWith('## ')) {
      flushList(`h-${index}`);
      elements.push(<h2 key={`h-${index}`}>{line.slice(3)}</h2>);
    } else if (line.startsWith('- ')) {
      if (listType && listType !== 'ul') flushList(`m-${index}`);
      listType = 'ul';
      listItems.push(line.slice(2));
    } else if (/^\d+\.\s/.test(line)) {
      if (listType && listType !== 'ol') flushList(`m-${index}`);
      listType = 'ol';
      listItems.push(line.replace(/^\d+\.\s/, ''));
    } else {
      flushList(`p-${index}`);
      elements.push(<p key={`p-${index}`}>{line}</p>);
    }
  });

  flushList('end');
  return elements;
}

export default function InfoModal({ modalData, onClose }) {
  if (!modalData) return null;

  return (
    <div
      className="overlay-backdrop centered"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()} id="info-modal">
        <div className="drawer-header">
          <div>
            <h3 id="info-modal-title" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
              {modalData.title}
            </h3>
            {modalData.subtitle && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {modalData.subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {modalData.isConfigured === false && (
            <div className="alert-box alert-warning">
              <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Este contenido es una plantilla editable preparada para que el administrador de
                Papelería Gladymar S.A.S. publique la información oficial vigente.
              </span>
            </div>
          )}

          <div className="markdown-content">{renderStructuredText(modalData.body)}</div>
        </div>
      </div>
    </div>
  );
}
