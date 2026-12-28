import React, { useMemo, useState } from 'react';
import {
  Bath,
  BedDouble,
  Compass,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Play,
  RotateCcw,
  Search,
  X
} from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
}

const isPlotListing = (p: Property) =>
  p.propertyType.toLowerCase().includes('plot') ||
  (p.bedrooms === 0 && p.bathrooms === 0 && p.garages === 0);

export const PropertyGrid: React.FC<Props> = ({
  content,
  properties,
  branches,
  onViewProperty,
  onInquireProperty
}) => {
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState<'all' | 'sale' | 'rent'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = content.categories || [];

  const getCategoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.label || slug;

  const getCategoryTone = (slug: string) => {
    const found = categories.find((c) => c.slug === slug);
    if (found) return found.tone;
    if (slug === 'available') return 'green';
    if (slug === 'reserved') return 'amber';
    if (slug === 'sold') return 'red';
    return 'neutral';
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (branchFilter !== 'all' && p.branchId !== branchFilter) return false;
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (categoryFilter !== 'all' && p.status !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.locationLabel} ${p.sizeLabel} ${p.propertyType} ${p.status} ${p.stories || ''} ${p.facing || ''} ${p.dimensions || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, query, branchFilter, purposeFilter, categoryFilter]);

  const hasFilters = query.trim() !== '' || branchFilter !== 'all' || purposeFilter !== 'all' || categoryFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setBranchFilter('all');
    setPurposeFilter('all');
    setCategoryFilter('all');
  };

  return (
    <section id="properties" className="section section--surface">
      <div className="wrap">
        <div className="section__head" style={{ marginBottom: 28 }}>
          <h2 className="display-h2">{content.catalogTitle || 'All Properties'}</h2>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            {filtered.length} of {properties.length} listings
          </div>
        </div>

        <div className="search-shell">
          <div className="search-box">
            <Search size={18} className="search-box__icon" />
            <input
              className="search-box__input"
              placeholder="Search society, size, single/double storey, or plot..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="search-box__clear" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <select className="select search-shell__branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {hasFilters && (
            <button type="button" className="btn btn--outline btn--sm" onClick={clearFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>

        <div className="pill-row" role="group" aria-label="Quick property filters">
          <button
            type="button"
            className={`filter-pill ${purposeFilter === 'all' && categoryFilter === 'all' ? 'filter-pill--active' : ''}`}
            onClick={() => { setPurposeFilter('all'); setCategoryFilter('all'); }}
          >
            All <span className="filter-pill__count">{properties.length}</span>
          </button>

          <button
            type="button"
            className={`filter-pill ${purposeFilter === 'sale' ? 'filter-pill--active' : ''}`}
            onClick={() => setPurposeFilter(purposeFilter === 'sale' ? 'all' : 'sale')}
          >
            For Sale <span className="filter-pill__count">{properties.filter((p) => p.purpose === 'sale').length}</span>
          </button>

          <button
            type="button"
            className={`filter-pill ${purposeFilter === 'rent' ? 'filter-pill--active' : ''}`}
            onClick={() => setPurposeFilter(purposeFilter === 'rent' ? 'all' : 'rent')}
          >
            For Rent <span className="filter-pill__count">{properties.filter((p) => p.purpose === 'rent').length}</span>
          </button>

          {categories.map((cat) => {
            const count = properties.filter((p) => p.status === cat.slug).length;
            const active = categoryFilter === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                className={`filter-pill ${active ? 'filter-pill--active' : ''}`}
                onClick={() => setCategoryFilter(active ? 'all' : cat.slug)}
              >
                {cat.label} <span className="filter-pill__count">{count}</span>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ margin: '0 0 16px', color: 'var(--ink-soft)' }}>No matching properties found.</p>
            <button type="button" className="btn btn--primary btn--sm" onClick={clearFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
          </div>
        ) : (
          <div className="prop-grid">
            {filtered.map((prop) => {
              const plot = isPlotListing(prop);
              return (
                <article key={prop.id} className="prop-card">
                  <div className="prop-card__img" onClick={() => onViewProperty(prop)}>
                    <img src={prop.coverImage} alt={prop.title} loading="lazy" />
                    <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge badge--tone-${getCategoryTone(prop.status)}`}>
                        {getCategoryLabel(prop.status)}
                      </span>
                      <span className="badge" style={{ background: 'rgba(15,15,13,0.75)', color: '#fff' }}>
                        {prop.purpose}
                      </span>
                      {prop.isCorner && (
                        <span className="badge badge--tone-amber">Corner</span>
                      )}
                    </div>
                    {prop.rooms.length > 0 && (
                      <div style={{ position: 'absolute', bottom: 12, right: 12 }}>
                        <span className="badge" style={{ background: 'rgba(15,15,13,0.82)', color: '#fff', gap: 5 }}>
                          <Play size={11} fill="currentColor" /> {prop.rooms.length} {prop.rooms.length === 1 ? 'Clip' : 'Clips'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="prop-card__body">
                    <div style={{ fontSize: '0.74rem', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-dark)', fontWeight: 700 }}>
                      {prop.sizeLabel} · {prop.propertyType}
                    </div>
                    <h3 className="display-h3" style={{ fontSize: '1.28rem', marginTop: 6 }}>{prop.title}</h3>
                    <div className="prop-card__price">{prop.pricePkr}</div>

                    <div className="prop-card__meta">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={14} /> {prop.locationLabel}
                      </span>
                      {plot ? (
                        <>
                          {prop.dimensions && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Maximize2 size={14} /> {prop.dimensions}
                            </span>
                          )}
                          {prop.facing && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Compass size={14} /> {prop.facing}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <BedDouble size={14} /> {prop.bedrooms}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <Bath size={14} /> {prop.bathrooms}
                          </span>
                          {prop.stories && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Layers size={14} /> {prop.stories}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <div className="prop-card__footer">
                      <button className="btn btn--primary btn--sm" style={{ flex: 1 }} onClick={() => onViewProperty(prop)}>
                        View Details
                      </button>
                      <button className="btn btn--outline btn--sm" onClick={() => onInquireProperty(prop)} aria-label="Inquire on WhatsApp">
                        <MessageCircle size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
