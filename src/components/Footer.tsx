import React from 'react';
import { MessageCircle } from 'lucide-react';
import { SiteContent } from '../types';

interface Props {
  content: SiteContent;
  onNavigate: (path: string) => void;
  onOpenInquiry: () => void;
}

export const Footer: React.FC<Props> = ({ content, onNavigate, onOpenInquiry }) => {
  const jumpTo = (id: string) => {
    if (window.location.pathname !== '/') {
      onNavigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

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
            <p style={{ color: 'var(--dark-muted)', maxWidth: 400, fontSize: '0.92rem', lineHeight: 1.65 }}>
              {content.footerBlurb}
            </p>
          </div>

          <div>
            <div className="footer-heading">Explore</div>
            <div className="footer-links">
              <button type="button" onClick={() => jumpTo('featured')}>{content.navLabels.featured}</button>
              <button type="button" onClick={() => jumpTo('properties')}>{content.navLabels.listings}</button>
              <button type="button" onClick={() => jumpTo('branches')}>{content.navLabels.branches}</button>
            </div>
          </div>

          <div>
            <div className="footer-heading">Direct Contact</div>
            <div className="footer-links">
              <span>{content.primaryPhone}</span>
              <span>{content.primaryEmail}</span>
              <span>{content.officeCity}</span>
              <button className="btn btn--accent btn--sm" style={{ marginTop: 10, width: 'fit-content' }} onClick={onOpenInquiry}>
                <MessageCircle size={14} />
                WhatsApp Advisor
              </button>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>{content.footerCopyright}</span>
          <span>Faisalabad Residential & Commercial Advisory</span>
        </div>
      </div>
    </footer>
  );
};
