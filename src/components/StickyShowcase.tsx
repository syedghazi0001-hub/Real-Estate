import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Car,
  Check,
  MapPin,
  MessageCircle,
  Play
} from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
}

/**
 * Sticky Horizontal Sliding Featured Showcase:
 * The section stays stuck in place while scrolling vertically, and cards
 * slide smoothly sideways (to the left) so the previous card glides left.
 * Card copy is clean and to-the-point: Title, Specs bullets, Highlights bullets, Buttons.
 */
export const StickyShowcase: React.FC<Props> = ({
  content,
  properties,
  onViewProperty,
  onInquireProperty
}) => {
  const featured = properties.filter((p) => p.featured);
  const items = featured.length > 0 ? featured : properties.slice(0, 4);
  const wrapperRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollOffsetPct, setScrollOffsetPct] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    let rafId = 0;

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = wrapperRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(Math.max(0, -rect.top), maxScroll);
        const progress = passed / maxScroll;
        const maxTranslate = (items.length - 1) * 100;
        setScrollOffsetPct(progress * maxTranslate);
        setActiveIdx(Math.min(items.length - 1, Math.round(progress * (items.length - 1))));
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, [items.length]);

  const jumpToCard = (idx: number) => {
    const el = wrapperRef.current;
    if (!el || items.length <= 1) return;
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetTop = el.offsetTop + (clamped / (items.length - 1)) * maxScroll;
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  if (items.length === 0) return null;

  const categoryLabel = (status: string) =>
    content.categories?.find((c) => c.slug === status)?.label || status;

  const categoryTone = (status: string) => {
    const found = content.categories?.find((c) => c.slug === status);
    if (found) return found.tone;
    if (status === 'available') return 'green';
    if (status === 'reserved') return 'amber';
    if (status === 'sold') return 'red';
    return 'neutral';
  };

  // Vertical scroll distance gives smooth sideways sliding through every featured card
  const scrollHeightVh = items.length > 1 ? 100 + (items.length - 1) * 85 : 100;

  return (
    <section
      ref={wrapperRef}
      id="featured"
      className="h-showcase"
      style={{ height: `${scrollHeightVh}vh` }}
      aria-label="Featured properties"
    >
      <div className="h-showcase__sticky">
        <div className="wrap h-showcase__top">
          <h2 className="display-h2">{content.showcaseTitle || 'Featured Properties'}</h2>

          {items.length > 1 && (
            <div className="h-showcase__controls">
              <button
                type="button"
                className="h-arrow-btn"
                disabled={activeIdx === 0}
                onClick={() => jumpToCard(activeIdx - 1)}
                aria-label="Previous property"
              >
                <ArrowLeft size={18} />
              </button>

              <div className="h-dots">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`h-dot ${idx === activeIdx ? 'h-dot--active' : ''}`}
                    onClick={() => jumpToCard(idx)}
                    aria-label={`Show ${item.title}`}
                  />
                ))}
              </div>

              <button
                type="button"
                className="h-arrow-btn"
                disabled={activeIdx === items.length - 1}
                onClick={() => jumpToCard(activeIdx + 1)}
                aria-label="Next property"
              >
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>

        <div className="h-showcase__viewport">
          <div
            className="h-showcase__track"
            style={{ transform: `translateX(-${scrollOffsetPct}%)` }}
          >
            {items.map((prop) => (
              <div key={prop.id} className="h-showcase__slide">
                <div className="wrap">
                  <article className="h-card">
                    <div
                      className="h-card__media"
                      onClick={() => onViewProperty(prop)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter') onViewProperty(prop); }}
                    >
                      <img src={prop.coverImage} alt={prop.title} />
                      <div className="h-card__media-overlay">
                        <div className="h-card__price">{prop.pricePkr}</div>
                        <span className="btn btn--light btn--sm">
                          <Play size={13} fill="currentColor" />
                          {prop.rooms.length} Videos
                        </span>
                      </div>
                    </div>

                    <div className="h-card__body">
                      <div className="h-card__header">
                        <span className={`badge badge--tone-${categoryTone(prop.status)}`}>
                          {categoryLabel(prop.status)}
                        </span>
                        <span className="h-card__size">{prop.sizeLabel}</span>
                      </div>

                      <h3 className="h-card__title">{prop.title}</h3>

                      <ul className="h-card__list">
                        <li><MapPin size={18} /> {prop.locationLabel}</li>
                        <li><BedDouble size={18} /> {prop.bedrooms} Bedrooms</li>
                        <li><Bath size={18} /> {prop.bathrooms} Bathrooms</li>
                        <li><Car size={18} /> {prop.garages} Car Parking</li>
                      </ul>

                      {prop.highlights.length > 0 && (
                        <ul className="h-card__highlights">
                          {prop.highlights.slice(0, 4).map((h) => (
                            <li key={h}>
                              <Check size={16} />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="h-card__actions">
                        <button className="btn btn--primary" onClick={() => onViewProperty(prop)}>
                          <Play size={15} />
                          View Details & Videos
                        </button>
                        <button className="btn btn--outline" onClick={() => onInquireProperty(prop)}>
                          <MessageCircle size={15} />
                          WhatsApp Inquiry
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
