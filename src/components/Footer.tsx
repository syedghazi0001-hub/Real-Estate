import React from 'react';
import { MessageCircle } from 'lucide-react';
import { SiteContent } from '../types';

interface Props {
  content: SiteContent;
  onNavigate: (path: string) => void;
  onOpenInquiry: () => void;
}

export const Footer: React.FC<Props> = ({ content, onNavigate, onOpenInquiry }) => {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <div className="nav__brand" style={{ marginBottom: 14 }}>
              <div className="nav__mark">{content.brandMonogram}</div>
              <div>
                <div className="nav__title">{content.brandName}</div>
                <div className="nav__tagline">{content.brandTagline}</div>
              </div>
            </div>
            <p style={{ color: 'var(--dark-muted)', maxWidth: 380, fontSize: '0.9rem' }}>
              {content.footerBlurb}
            </p>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#d6ba84', marginBottom: 14, fontWeight: 600 }}>
              Direct Contact
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem', color: 'var(--dark-muted)' }}>
              <span>{content.primaryPhone}</span>
              <span>{content.primaryEmail}</span>
              <span>{content.officeCity}</span>
              <button className="btn btn--accent btn--sm" style={{ marginTop: 10, width: 'fit-content' }} onClick={onOpenInquiry}>
                <MessageCircle size={14} />
                WhatsApp Advisor
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#d6ba84', marginBottom: 14, fontWeight: 600 }}>
              Management Access
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem', color: 'var(--dark-muted)' }}>
              <a href="/control" onClick={(e) => { e.preventDefault(); onNavigate('/control'); }} style={{ cursor: 'pointer' }}>
                Owner Panel (/control)
              </a>
              <a href="/dev-panel" onClick={(e) => { e.preventDefault(); onNavigate('/dev-panel'); }} style={{ cursor: 'pointer' }}>
                Developer CMS (/dev-panel)
              </a>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 24, fontSize: '0.8rem', color: 'var(--dark-muted)' }}>
          <span>{content.footerCopyright}</span>
          <span>Powered by Cloudflare D1 · R2 · Backblaze B2 · Cloudinary</span>
        </div>
      </div>
    </footer>
  );
};
