import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bath, BedDouble, Car, MapPin, Play } from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
}

export const StickyShowcase: React.FC<Props> = ({
  content,
  properties,
  branches,
  onViewProperty,
  onInquireProperty
}) => {
  const featured = properties.filter((p) => p.featured);
  const items = featured.length > 0 ? featured : properties.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-idx') || 0);
            setActiveIdx(idx);
          }
        });
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: 0.1 }
    );

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [items.length]);

  const current = items[activeIdx] || items[0];
  if (!current) return null;

  const branchName = (branchId: string) => branches.find((b) => b.id === branchId)?.name || 'Main Office';

  return (
    <section id="featured" className="section">
      <div className="wrap">
        <div className="section__head">
          <div className="section__head-copy">
            <span className="eyebrow">{content.showcaseEyebrow}</span>
            <h2 className="display-h2">{content.showcaseTitle}</h2>
            <p className="section__desc">{content.showcaseDescription}</p>
          </div>
          <a href="#properties" className="btn btn--outline">
            View All Properties
            <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="showcase-grid">
          <div className="showcase-sticky">
            <div className="showcase-frame" onClick={() => onViewProperty(current)} style={{ cursor: 'pointer' }}>
              <img key={current.id} src={current.coverImage} alt={current.title} />
              <div className="showcase-frame__bar">
                <div>
                  <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.8 }}>
                    {current.locationLabel} · {current.sizeLabel}
                  </div>
                  <div className="showcase-frame__price" style={{ marginTop: 4 }}>{current.pricePkr}</div>
                </div>
                <span className="btn btn--light btn--sm">
                  <Play size={13} fill="currentColor" />
                  {current.rooms.length} Room Videos
                </span>
              </div>
            </div>
          </div>

          <div className="showcase-list">
            {items.map((prop, idx) => {
              const isActive = idx === activeIdx;
              return (
                <div
                  key={prop.id}
                  data-idx={idx}
                  ref={(el) => { itemRefs.current[idx] = el; }}
                  className={`showcase-item ${isActive ? 'showcase-item--active' : 'showcase-item--inactive'}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <div className="showcase-item__top">
                    <span className="showcase-item__index">
                      {String(idx + 1).padStart(2, '0')} / {branchName(prop.branchId)}
                    </span>
                    <span className={`badge badge--${prop.status}`}>{prop.status}</span>
                  </div>

                  <h3 className="display-h3">{prop.title}</h3>
                  <p style={{ color: 'var(--ink-soft)', margin: '10px 0 0', fontSize: '0.94rem' }}>
                    {prop.summary}
                  </p>

                  <div className="showcase-specs">
                    <span><MapPin size={15} /> {prop.locationLabel}</span>
                    <span><BedDouble size={15} /> {prop.bedrooms} Beds</span>
                    <span><Bath size={15} /> {prop.bathrooms} Baths</span>
                    <span><Car size={15} /> {prop.garages} Cars</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={(e) => { e.stopPropagation(); onViewProperty(prop); }}
                    >
                      <Play size={14} />
                      View Details & Videos
                    </button>
                    <button
                      className="btn btn--outline btn--sm"
                      onClick={(e) => { e.stopPropagation(); onInquireProperty(prop); }}
                    >
                      WhatsApp Inquiry
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
