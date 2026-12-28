import React, { useMemo, useState } from 'react';
import { Bath, BedDouble, MapPin, MessageCircle, Play, Search } from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
}

export const PropertyGrid: React.FC<Props> = ({
  content,
  properties,
  branches,
  onViewProperty,
  onInquireProperty
}) => {
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (branchFilter !== 'all' && p.branchId !== branchFilter) return false;
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.locationLabel} ${p.sizeLabel} ${p.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, query, branchFilter, purposeFilter, statusFilter]);

  return (
    <section id="properties" className="section section--surface">
      <div className="wrap">
        <div className="section__head">
          <div className="section__head-copy">
            <span className="eyebrow">{content.catalogEyebrow}</span>
            <h2 className="display-h2">{content.catalogTitle}</h2>
            <p className="section__desc">{content.catalogDescription}</p>
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Showing {filtered.length} of {properties.length} properties
          </div>
        </div>

        <div className="filters-bar">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', opacity: 0.45 }} />
            <input
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search society, marla, kanal..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select className="select" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          <select className="select" value={purposeFilter} onChange={(e) => setPurposeFilter(e.target.value)}>
            <option value="all">Sale & Rent</option>
            <option value="sale">For Sale</option>
            <option value="rent">For Rent</option>
          </select>

          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>No matching properties found. Try clearing one of the filters.</p>
          </div>
        ) : (
          <div className="prop-grid">
            {filtered.map((prop) => (
              <article key={prop.id} className="prop-card">
                <div className="prop-card__img" onClick={() => onViewProperty(prop)}>
                  <img src={prop.coverImage} alt={prop.title} loading="lazy" />
                  <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
                    <span className={`badge badge--${prop.status}`}>{prop.status}</span>
                    <span className="badge badge--neutral" style={{ background: 'rgba(23,22,20,0.72)', color: '#fff' }}>
                      {prop.purpose}
                    </span>
                  </div>
                  {prop.rooms.length > 0 && (
                    <div style={{ position: 'absolute', bottom: 12, right: 12 }}>
                      <span className="badge" style={{ background: 'rgba(23,22,20,0.82)', color: '#fff', gap: 5 }}>
                        <Play size={11} fill="currentColor" /> {prop.rooms.length} Clips
                      </span>
                    </div>
                  )}
                </div>

                <div className="prop-card__body">
                  <div style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-dark)', fontWeight: 600 }}>
                    {prop.sizeLabel} · {prop.propertyType}
                  </div>
                  <h3 className="display-h3" style={{ fontSize: '1.38rem', marginTop: 4 }}>{prop.title}</h3>
                  <div className="prop-card__price">{prop.pricePkr}</div>

                  <div className="prop-card__meta">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MapPin size={14} /> {prop.locationLabel}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><BedDouble size={14} /> {prop.bedrooms}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Bath size={14} /> {prop.bathrooms}</span>
                  </div>

                  <div className="prop-card__footer">
                    <button className="btn btn--primary btn--sm" style={{ flex: 1 }} onClick={() => onViewProperty(prop)}>
                      View Tour
                    </button>
                    <button className="btn btn--outline btn--sm" onClick={() => onInquireProperty(prop)} aria-label="Inquire on WhatsApp">
                      <MessageCircle size={15} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
