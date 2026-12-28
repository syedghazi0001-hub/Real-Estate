import React, { useEffect, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { SiteContent } from '../types';

interface Props {
  content: SiteContent;
  solid?: boolean;
  onNavigate: (path: string) => void;
  onOpenInquiry: () => void;
}

export const Navbar: React.FC<Props> = ({ content, solid = false, onNavigate, onOpenInquiry }) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isSolid = solid || scrolled;

  const jumpTo = (id: string) => {
    setOpen(false);
    if (window.location.pathname !== '/') {
      onNavigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <header className={`nav ${isSolid ? 'nav--solid' : ''}`}>
        <div className="wrap nav__inner">
          <a
            href="/"
            className="nav__brand"
            onClick={(e) => { e.preventDefault(); onNavigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            <div className="nav__mark">{content.brandMonogram}</div>
            <div>
              <div className="nav__title">{content.brandName}</div>
              <div className="nav__tagline">{content.brandTagline}</div>
            </div>
          </a>

          <nav className="nav__links" aria-label="Primary">
            <span className="nav__link" onClick={() => jumpTo('featured')}>{content.navLabels.featured}</span>
            <span className="nav__link" onClick={() => jumpTo('properties')}>{content.navLabels.listings}</span>
            <span className="nav__link" onClick={() => jumpTo('branches')}>{content.navLabels.branches}</span>
          </nav>

          <div className="nav__actions">
            <button className="btn btn--accent btn--sm btn--desktop" onClick={onOpenInquiry}>
              <MessageCircle size={15} />
              {content.navLabels.contact}
            </button>
            <button
              className="nav__menu-btn"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="mobile-drawer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="nav__title" style={{ color: '#fff' }}>{content.brandName}</div>
            <button className="nav__menu-btn" style={{ display: 'inline-flex', color: '#fff' }} onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, fontFamily: 'var(--font-display)', fontSize: '2.2rem' }}>
            <a onClick={() => jumpTo('featured')} style={{ cursor: 'pointer' }}>{content.navLabels.featured}</a>
            <a onClick={() => jumpTo('properties')} style={{ cursor: 'pointer' }}>{content.navLabels.listings}</a>
            <a onClick={() => jumpTo('branches')} style={{ cursor: 'pointer' }}>{content.navLabels.branches}</a>
            <a onClick={() => { setOpen(false); onNavigate('/control'); }} style={{ cursor: 'pointer', fontSize: '1.3rem', color: '#d6ba84' }}>Owner Panel</a>
          </div>

          <button className="btn btn--accent" onClick={() => { setOpen(false); onOpenInquiry(); }}>
            <MessageCircle size={16} />
            {content.navLabels.contact}
          </button>
        </div>
      )}
    </>
  );
};
