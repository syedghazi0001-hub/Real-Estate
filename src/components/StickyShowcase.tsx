import React from 'react';
import { ArrowUpRight, Bath, BedDouble, Car, MapPin, MessageCircle, Play } from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
}

/**
 * Stable alternating featured property cards.
 * Every card stays firmly in place — no disappearing or overlapping sticky stacks.
 */
export const StickyShowcase: React.FC<Props> = ({
  content,
  properties,
  branches,
  onViewProperty,
  onInquireProperty
}) => {
  const featured = properties.filter((p) => p.featured);
  const items = featured.length > 0 ? featured : properties.slice(0, 4);

  if (items.length === 0) return null;

  const branchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name || 'Main Office';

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

        <div className="featured-list">
          {items.map((prop, idx) => (
            <article
              key={prop.id}
              className={`featured-row ${idx % 2 === 1 ? 'featured-row--reverse' : ''}`}
            >
              <div
                className="featured-row__media"
                onClick={() => onViewProperty(prop)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') onViewProperty(prop); }}
              >
                <img src={prop.coverImage} alt={prop.title} />
                <div className="featured-row__overlay">
                  <div>
                    <div className="featured-row__loc">
                      {prop.locationLabel} · {prop.sizeLabel}
                    </div>
                    <div className="featured-row__price">{prop.pricePkr}</div>
                  </div>
                  <span className="btn btn--light btn--sm">
                    <Play size={13} fill="currentColor" />
                    {prop.rooms.length} Room Videos
                  </span>
                </div>
              </div>

              <div className="featured-row__body">
                <div className="featured-row__top">
                  <span className="showcase-item__index">
                    {String(idx + 1).padStart(2, '0')} / {branchName(prop.branchId)}
                  </span>
                  <span className={`badge badge--tone-${categoryTone(prop.status)}`}>
                    {categoryLabel(prop.status)}
                  </span>
                </div>

                <h3 className="display-h3 featured-row__title">{prop.title}</h3>
                <p className="featured-row__summary">{prop.summary}</p>

                <div className="featured-row__specs">
                  <span><MapPin size={15} /> {prop.locationLabel}</span>
                  <span><BedDouble size={15} /> {prop.bedrooms} Beds</span>
                  <span><Bath size={15} /> {prop.bathrooms} Baths</span>
                  <span><Car size={15} /> {prop.garages} Cars</span>
                </div>

                {prop.highlights.length > 0 && (
                  <div className="featured-row__tags">
                    {prop.highlights.slice(0, 4).map((tag) => (
                      <span key={tag} className="paired-tag">{tag}</span>
                    ))}
                  </div>
                )}

                <div className="featured-row__actions">
                  <button className="btn btn--primary" onClick={() => onViewProperty(prop)}>
                    <Play size={14} />
                    View Details & Videos
                  </button>
                  <button className="btn btn--outline" onClick={() => onInquireProperty(prop)}>
                    <MessageCircle size={14} />
                    WhatsApp Inquiry
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
