import React, { useEffect, useMemo, useState } from 'react';
import {
  Bath,
  BedDouble,
  Compass,
  Heart,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';
import {
  formatDistance,
  GeoCoords,
  geocodePlaceName,
  haversineDistanceKm
} from '../lib/locationSearch';
import { parseBudgetInput, parsePkrAmount } from '../lib/priceUtils';

interface Props {
  content: SiteContent;
  properties: Property[];
  branches: Branch[];
  shortlistIds: string[];
  onToggleShortlist: (id: string) => void;
  onViewProperty: (property: Property) => void;
  onInquireProperty: (property: Property) => void;
  onOpenRequirement: (prefillArea?: string, prefillBudget?: string) => void;
}

const isPlotListing = (p: Property) =>
  p.propertyType.toLowerCase().includes('plot') ||
  (p.bedrooms === 0 && p.bathrooms === 0 && p.garages === 0);

const SALE_BUDGET_PRESETS = [
  { id: 'all', label: 'Any Budget', min: '', max: '' },
  { id: 'u3', label: 'Under 3 Cr', min: '', max: '3 Cr' },
  { id: '3to7', label: '3 – 7 Cr', min: '3 Cr', max: '7 Cr' },
  { id: '7to15', label: '7 – 15 Cr', min: '7 Cr', max: '15 Cr' },
  { id: '15p', label: '15+ Cr', min: '15 Cr', max: '' }
];

const RENT_BUDGET_PRESETS = [
  { id: 'all', label: 'Any Rent', min: '', max: '' },
  { id: 'r2', label: 'Under 2 Lac', min: '', max: '2 Lac' },
  { id: 'r2to5', label: '2 – 5 Lac', min: '2 Lac', max: '5 Lac' },
  { id: 'r5p', label: '5+ Lac', min: '5 Lac', max: '' }
];

export const PropertyGrid: React.FC<Props> = ({
  content,
  properties,
  branches,
  shortlistIds,
  onToggleShortlist,
  onViewProperty,
  onInquireProperty,
  onOpenRequirement
}) => {
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [purposeFilter, setPurposeFilter] = useState<'all' | 'sale' | 'rent'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Strong Budget Filter
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [showBudgetRow, setShowBudgetRow] = useState(true);
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'nearest'>('default');

  // Automatic Zero-Manual-Tagging Nearby Location Search
  const [nearCenter, setNearCenter] = useState<{ coords: GeoCoords; label: string; isFallback: boolean } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoNote, setGeoNote] = useState('');

  const categories = content.categories || [];
  const defaultUnit: 'cr' | 'lac' = purposeFilter === 'rent' ? 'lac' : 'cr';
  const budgetPresets = purposeFilter === 'rent' ? RENT_BUDGET_PRESETS : SALE_BUDGET_PRESETS;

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

  // Pre-filter by branch, purpose, category, and budget
  const baseFiltered = useMemo(() => {
    const minVal = parseBudgetInput(minBudget, defaultUnit);
    const maxVal = parseBudgetInput(maxBudget, defaultUnit);

    return properties.filter((p) => {
      if (branchFilter !== 'all' && p.branchId !== branchFilter) return false;
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (categoryFilter !== 'all' && p.status !== categoryFilter) return false;

      if (minVal > 0 || maxVal > 0) {
        const price = parsePkrAmount(p.pricePkr);
        if (price <= 0) return false;
        if (minVal > 0 && price < minVal) return false;
        if (maxVal > 0 && price > maxVal) return false;
      }
      return true;
    });
  }, [properties, branchFilter, purposeFilter, categoryFilter, minBudget, maxBudget, defaultUnit]);

  // Exact text matches
  const exactMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseFiltered;
    return baseFiltered.filter((p) => {
      const hay = `${p.title} ${p.locationLabel} ${p.sizeLabel} ${p.propertyType} ${p.status} ${p.stories || ''} ${p.facing || ''} ${p.dimensions || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [baseFiltered, query]);

  // Auto-geocode typed area name whenever exact text matches = 0 (zero manual tags needed!)
  useEffect(() => {
    const q = query.trim();
    if (!q || q.length < 3) {
      setNearCenter((prev) => (prev && !prev.isFallback ? prev : null));
      setGeoNote('');
      return;
    }

    if (exactMatches.length > 0) {
      setNearCenter((prev) => (prev && !prev.isFallback ? prev : null));
      setGeoNote('');
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setGeoLoading(true);
      const cityHint = (content.officeCity || '').split(',')[0].trim();
      const coords = await geocodePlaceName(q, cityHint);
      if (cancelled) return;
      setGeoLoading(false);

      if (coords) {
        setNearCenter({ coords, label: q, isFallback: true });
        setGeoNote('');
      } else {
        setNearCenter(null);
        setGeoNote(`"${q}" ki exact location map par nahi mili — spelling check karein ya budget filter adjust karein.`);
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, exactMatches.length, content.officeCity]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoNote('Aapka browser GPS location support nahi karta.');
      return;
    }
    setGeoLoading(true);
    setGeoNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setQuery('');
        setNearCenter({
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          label: 'Your Location',
          isFallback: false
        });
        setSortBy('nearest');
      },
      () => {
        setGeoLoading(false);
        setGeoNote('Location permission allow karein taake qareeb wali properties show hon.');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  // Compute final displayed items with distance + sorting
  const { displayItems, isShowingNearbyFallback } = useMemo(() => {
    const fallback = query.trim().length >= 3 && exactMatches.length === 0 && Boolean(nearCenter?.isFallback);
    const source = fallback ? baseFiltered : exactMatches;

    const enriched = source.map((p) => {
      let distanceKm: number | null = null;
      if (nearCenter && typeof p.lat === 'number' && typeof p.lng === 'number') {
        distanceKm = haversineDistanceKm(nearCenter.coords, { lat: p.lat, lng: p.lng });
      }
      return { property: p, distanceKm, numericPrice: parsePkrAmount(p.pricePkr) };
    });

    enriched.sort((a, b) => {
      if (fallback || sortBy === 'nearest') {
        const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
      }
      if (sortBy === 'price_asc') {
        const pa = a.numericPrice || Number.POSITIVE_INFINITY;
        const pb = b.numericPrice || Number.POSITIVE_INFINITY;
        if (pa !== pb) return pa - pb;
      }
      if (sortBy === 'price_desc') {
        if (a.numericPrice !== b.numericPrice) return b.numericPrice - a.numericPrice;
      }
      return 0;
    });

    return { displayItems: enriched, isShowingNearbyFallback: fallback };
  }, [baseFiltered, exactMatches, nearCenter, query, sortBy]);

  const hasFilters =
    query.trim() !== '' ||
    branchFilter !== 'all' ||
    purposeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    minBudget.trim() !== '' ||
    maxBudget.trim() !== '' ||
    nearCenter !== null;

  const clearFilters = () => {
    setQuery('');
    setBranchFilter('all');
    setPurposeFilter('all');
    setCategoryFilter('all');
    setMinBudget('');
    setMaxBudget('');
    setSortBy('default');
    setNearCenter(null);
    setGeoNote('');
  };

  return (
    <section id="properties" className="section section--surface">
      <div className="wrap">
        <div className="section__head" style={{ marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 className="display-h2">{content.catalogTitle || 'All Properties'}</h2>
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', fontWeight: 600, marginTop: 4 }}>
              {displayItems.length} of {properties.length} listings
              {nearCenter && !isShowingNearbyFallback && ` · Sorted near ${nearCenter.label}`}
            </div>
          </div>

          <button
            type="button"
            className="btn btn--accent btn--sm"
            onClick={() => onOpenRequirement(query.trim(), maxBudget.trim() || minBudget.trim())}
          >
            <PlusCircle size={15} />
            Post Your Requirement
          </button>
        </div>

        {/* Main Search + GPS Near Me + Branch + Sort */}
        <div className="search-shell">
          <div className="search-box">
            {geoLoading ? (
              <Loader2 size={18} className="search-box__icon spin-icon" />
            ) : (
              <Search size={18} className="search-box__icon" />
            )}
            <input
              className="search-box__input"
              placeholder="Search any area (even nearby), size, storey, or plot..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="search-box__clear" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`btn btn--sm ${nearCenter && !nearCenter.isFallback ? 'btn--primary' : 'btn--outline'}`}
            onClick={handleUseMyLocation}
            title="Sort properties nearest to your current location"
          >
            <Navigation size={14} /> Near Me
          </button>

          <select className="select search-shell__branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          <select
            className="select search-shell__sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort properties"
          >
            <option value="default">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            {nearCenter && <option value="nearest">Distance: Nearest First</option>}
          </select>

          <button
            type="button"
            className={`btn btn--sm ${showBudgetRow ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setShowBudgetRow((v) => !v)}
          >
            <SlidersHorizontal size={14} /> Budget
          </button>

          {hasFilters && (
            <button type="button" className="btn btn--outline btn--sm" onClick={clearFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>

        {/* Dedicated Budget Filter Bar */}
        {showBudgetRow && (
          <div className="budget-bar">
            <div className="budget-inputs">
              <div className="budget-field">
                <label className="budget-field__label">Min ({defaultUnit === 'lac' ? 'Lac' : 'Cr'})</label>
                <input
                  className="input budget-field__input"
                  placeholder={defaultUnit === 'lac' ? 'e.g. 1 Lac' : 'e.g. 2 Cr'}
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                />
              </div>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700, paddingTop: 18 }}>–</span>
              <div className="budget-field">
                <label className="budget-field__label">Max ({defaultUnit === 'lac' ? 'Lac' : 'Cr'})</label>
                <input
                  className="input budget-field__input"
                  placeholder={defaultUnit === 'lac' ? 'e.g. 5 Lac' : 'e.g. 10 Cr'}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                />
              </div>
            </div>

            <div className="budget-presets">
              {budgetPresets.map((preset) => {
                const active = minBudget === preset.min && maxBudget === preset.max;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`filter-pill ${active ? 'filter-pill--active' : ''}`}
                    onClick={() => {
                      setMinBudget(preset.min);
                      setMaxBudget(preset.max);
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Purpose & Category Pills */}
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
            onClick={() => { setPurposeFilter(purposeFilter === 'sale' ? 'all' : 'sale'); setMinBudget(''); setMaxBudget(''); }}
          >
            For Sale <span className="filter-pill__count">{properties.filter((p) => p.purpose === 'sale').length}</span>
          </button>

          <button
            type="button"
            className={`filter-pill ${purposeFilter === 'rent' ? 'filter-pill--active' : ''}`}
            onClick={() => { setPurposeFilter(purposeFilter === 'rent' ? 'all' : 'rent'); setMinBudget(''); setMaxBudget(''); }}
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

        {/* Automatic Nearby Fallback Notice */}
        {isShowingNearbyFallback && nearCenter && (
          <div className="nearby-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <MapPin size={18} color="#8a5f13" />
              <span>
                No exact property in <strong>“{nearCenter.label}”</strong> yet — showing the <strong>nearest available properties</strong> automatically sorted by distance.
              </span>
            </div>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onOpenRequirement(nearCenter.label, maxBudget || minBudget)}
            >
              Request in {nearCenter.label}
            </button>
          </div>
        )}

        {geoNote && !isShowingNearbyFallback && (
          <div className="nearby-banner nearby-banner--muted">{geoNote}</div>
        )}

        {displayItems.length === 0 ? (
          <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ margin: '0 0 16px', color: 'var(--ink-soft)', fontSize: '1rem' }}>
              No matching properties found for your current filters.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--accent btn--sm" onClick={() => onOpenRequirement(query.trim(), maxBudget || minBudget)}>
                <PlusCircle size={14} /> Post Your Requirement
              </button>
              <button type="button" className="btn btn--outline btn--sm" onClick={clearFilters}>
                <RotateCcw size={14} /> Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="prop-grid">
            {displayItems.map(({ property: prop, distanceKm }) => {
              const plot = isPlotListing(prop);
              const saved = shortlistIds.includes(prop.id);

              return (
                <article key={prop.id} className="prop-card">
                  <div className="prop-card__img" onClick={() => onViewProperty(prop)}>
                    <img src={prop.coverImage} alt={prop.title} loading="lazy" />

                    <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: '76%' }}>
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

                    <button
                      type="button"
                      className={`heart-btn ${saved ? 'heart-btn--active' : ''}`}
                      onClick={(e) => { e.stopPropagation(); onToggleShortlist(prop.id); }}
                      aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
                    >
                      <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
                    </button>

                    <div style={{ position: 'absolute', bottom: 12, left: 12, right: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      {distanceKm !== null ? (
                        <span className="badge" style={{ background: 'rgba(200,145,46,0.95)', color: '#111', gap: 4 }}>
                          <MapPin size={11} /> {formatDistance(distanceKm)}
                        </span>
                      ) : <span />}

                      {prop.rooms.length > 0 && (
                        <span className="badge" style={{ background: 'rgba(15,15,13,0.82)', color: '#fff', gap: 5 }}>
                          <Play size={11} fill="currentColor" /> {prop.rooms.length} {prop.rooms.length === 1 ? 'Clip' : 'Clips'}
                        </span>
                      )}
                    </div>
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
