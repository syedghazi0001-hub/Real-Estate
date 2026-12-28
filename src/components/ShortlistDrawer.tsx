import React from 'react';
import { Heart, MapPin, MessageCircle, Trash2, X } from 'lucide-react';
import { Property, SiteContent } from '../types';
import { openWhatsappRedirect } from '../lib/whatsapp';

interface Props {
  open: boolean;
  content: SiteContent;
  properties: Property[];
  shortlistIds: string[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onViewProperty: (p: Property) => void;
}

export const ShortlistDrawer: React.FC<Props> = ({
  open,
  content,
  properties,
  shortlistIds,
  onClose,
  onRemove,
  onClearAll,
  onViewProperty
}) => {
  if (!open) return null;

  const saved = properties.filter((p) => shortlistIds.includes(p.id));

  const shareOnWhatsapp = () => {
    if (saved.length === 0) return;
    const lines = saved.map(
      (p, i) =>
        `${i + 1}. ${p.title} — ${p.pricePkr} (${p.sizeLabel}, ${p.locationLabel})\n${window.location.origin}/property/${p.slug || p.id}`
    );
    const msg = `Assalam-o-Alaikum, I saved these ${saved.length} properties on ${content.brandName} and would like details / a viewing:\n\n${lines.join('\n\n')}`;
    openWhatsappRedirect(content.primaryWhatsapp, msg);
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="shortlist-drawer" onClick={(e) => e.stopPropagation()} aria-label="Saved shortlist">
        <div className="shortlist-drawer__head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Heart size={18} fill="#c8912e" color="#c8912e" />
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Saved Shortlist ({saved.length})</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close shortlist">
            <X size={18} />
          </button>
        </div>

        <div className="shortlist-drawer__body">
          {saved.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--ink-muted)' }}>
              <Heart size={32} style={{ opacity: 0.35, marginBottom: 10 }} />
              <p style={{ margin: 0 }}>Tap the heart icon on any property to save it here and share your shortlist on WhatsApp.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {saved.map((p) => (
                <div key={p.id} className="shortlist-item">
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    onClick={() => { onClose(); onViewProperty(p); }}
                    style={{ width: 76, height: 64, objectFit: 'cover', borderRadius: 10, cursor: 'pointer', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      onClick={() => { onClose(); onViewProperty(p); }}
                      style={{ fontWeight: 700, fontSize: '0.92rem', cursor: 'pointer', lineHeight: 1.25 }}
                    >
                      {p.title}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--accent-dark)', fontWeight: 700, marginTop: 3 }}>
                      {p.pricePkr}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <MapPin size={12} /> {p.locationLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onRemove(p.id)}
                    aria-label="Remove from shortlist"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {saved.length > 0 && (
          <div className="shortlist-drawer__foot">
            <button type="button" className="btn btn--accent" style={{ width: '100%' }} onClick={shareOnWhatsapp}>
              <MessageCircle size={17} />
              Share Shortlist on WhatsApp
            </button>
            <button type="button" className="btn btn--outline btn--sm" style={{ width: '100%' }} onClick={onClearAll}>
              Clear All
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
