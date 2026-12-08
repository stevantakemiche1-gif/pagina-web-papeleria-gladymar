import React from 'react';
import { Award, ChevronRight, FileCheck2, ShieldCheck } from 'lucide-react';

const ICON_MAP = {
  'bono-comfaoriente': FileCheck2,
  'garantias-envios': ShieldCheck,
  'club-clientes': Award,
};

export default function HelpCenter({ helpArticles, onOpenArticle }) {
  return (
    <section className="section-block" id="centro-ayuda">
      <div className="container">
        <div className="section-header">
          <div>
            <h2>Centro de ayuda</h2>
            <p>
              Consulta información clave sobre bonos, garantías, envíos y beneficios para clientes
              frecuentes.
            </p>
          </div>
        </div>

        <div className="help-grid">
          {helpArticles.map((article) => {
            const Icon = ICON_MAP[article.slug] || FileCheck2;
            return (
              <article key={article.slug} className="help-card" id={`help-card-${article.slug}`}>
                <div>
                  <div className="help-icon-wrap">
                    <Icon size={22} />
                  </div>
                  <h3>{article.title}</h3>
                  <p>{article.summary}</p>
                </div>

                <button
                  type="button"
                  id={`help-btn-${article.slug}`}
                  className="help-cta-btn"
                  onClick={() => onOpenArticle(article)}
                >
                  <span>{article.cta_label}</span>
                  <ChevronRight size={16} />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
