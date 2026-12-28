import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Car,
  Check,
  Compass,
  ExternalLink,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Play,
  Route,
  Volume2,
  VolumeX
} from 'lucide-react';
import { Branch, Property, RoomVideo, SiteContent } from '../types';
import { extractYoutubeId } from '../lib/storageRouter';
import { buildGoogleMapsUrl } from '../lib/locationSearch';

interface Props {
  content: SiteContent;
  property: Property;
  branch?: Branch;
  onBack: () => void;
  onInquire: (property: Property, roomContext?: string) => void;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

const isPlotListing = (p: Property) =>
  p.propertyType.toLowerCase().includes('plot') ||
  (p.bedrooms === 0 && p.bathrooms === 0 && p.garages === 0);

const RoomVideoRow: React.FC<{
  room: RoomVideo;
  index: number;
  isActive: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onAskAboutRoom: () => void;
}> = ({ room, index, isActive, muted, onToggleMute, onAskAboutRoom }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytId = room.provider === 'youtube' ? extractYoutubeId(room.videoUrl) : null;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !room.videoUrl || room.provider === 'youtube') return;
    if (isActive) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive, room.videoUrl, room.provider]);

  const cleanTitle = room.roomName.replace(/^Room \d+\s*·\s*/i, '');

  return (
    <article id={`room-${room.id}`} data-room-idx={index} className="pd-room-card">
      <div className="pd-room-media">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
            title={cleanTitle}
            style={{ width: '100%', height: '100%', border: 0 }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : room.videoUrl ? (
          <>
            <video
              ref={videoRef}
              src={room.videoUrl}
              poster={room.posterUrl}
              muted={muted}
              loop
              playsInline
              preload="metadata"
              controls
            />
            <button
              onClick={onToggleMute}
              className="btn btn--outline-light btn--sm"
              style={{ position: 'absolute', top: 14, right: 14, zIndex: 5 }}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              {muted ? 'Muted' : 'Sound'}
            </button>
          </>
        ) : (
          <>
            <img src={room.posterUrl} alt={cleanTitle} />
            <div className="room-player-overlay">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="badge" style={{ background: 'rgba(13,13,12,0.78)', color: '#fff' }}>
                  Clip {String(index + 1).padStart(2, '0')}
                </span>
                {room.floorLabel && (
                  <span className="badge" style={{ background: 'rgba(200,145,46,0.9)', color: '#111' }}>
                    {room.floorLabel}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="pd-play-circle">
                  <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
                </div>
                <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Video coming soon</span>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="pd-room-body">
        <div className="pd-room-num">
          {room.floorLabel ? `${room.floorLabel} · ` : ''}Clip {String(index + 1).padStart(2, '0')}
        </div>
        <h3 className="pd-room-title">{cleanTitle}</h3>
        {room.description && <p className="pd-room-desc">{room.description}</p>}
        <button className="btn btn--primary btn--sm" style={{ width: 'fit-content' }} onClick={onAskAboutRoom}>
          <MessageCircle size={15} />
          Ask About This Room
        </button>
      </div>
    </article>
  );
};

export const PropertyDetailView: React.FC<Props> = ({ content, property, branch, onBack, onInquire, isSaved = false, onToggleSave }) => {
  const allRooms = property.rooms || [];
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);

  const floorList = useMemo(() => {
    const seen: string[] = [];
    allRooms.forEach((r) => {
      const label = (r.floorLabel || '').trim();
      if (label && !seen.includes(label)) seen.push(label);
    });
    return seen;
  }, [allRooms]);

  const rooms = useMemo(() => {
    if (selectedFloor === 'all') return allRooms;
    return allRooms.filter((r) => (r.floorLabel || '').trim() === selectedFloor);
  }, [allRooms, selectedFloor]);

  useEffect(() => {
    setSelectedFloor('all');
    setActiveIdx(0);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [property.id]);

  useEffect(() => {
    if (rooms.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveIdx(Number(entry.target.getAttribute('data-room-idx') || 0));
          }
        });
      },
      { rootMargin: '-30% 0px -40% 0px', threshold: 0.2 }
    );
    rooms.forEach((r) => {
      const el = document.getElementById(`room-${r.id}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [rooms]);

  const ytFullId = extractYoutubeId(property.youtubeTourUrl);
  const categoryLabel = content.categories?.find((c) => c.slug === property.status)?.label || property.status;
  const categoryTone = content.categories?.find((c) => c.slug === property.status)?.tone || 'neutral';
  const plot = isPlotListing(property);

  const factItems = [
    property.stories ? { label: 'Storeys / Type', value: property.stories } : null,
    property.dimensions ? { label: 'Dimensions', value: property.dimensions } : null,
    property.coveredAreaSqFt ? { label: 'Covered Area', value: property.coveredAreaSqFt } : null,
    property.facing ? { label: 'Facing', value: property.facing } : null,
    property.roadWidth ? { label: 'Road Width', value: property.roadWidth } : null,
    property.isCorner ? { label: 'Plot Position', value: 'Corner (Two-Side Open)' } : null,
    property.furnishing ? { label: 'Furnishing', value: property.furnishing } : null,
    property.possession ? { label: 'Possession', value: property.possession } : null
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="pd-page">
      <section className="pd-hero">
        <div className="wrap">
          <button className="btn btn--outline-light btn--sm" style={{ marginBottom: 22 }} onClick={onBack}>
            <ArrowLeft size={15} />
            Back to Listings
          </button>

          <div className="pd-hero__grid">
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <span className={`badge badge--tone-${categoryTone}`}>{categoryLabel}</span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                  For {property.purpose}
                </span>
                {property.isCorner && (
                  <span className="badge badge--tone-amber">Corner</span>
                )}
              </div>

              <h1 className="pd-hero__title">{property.title}</h1>

              <div className="pd-hero__loc" style={{ flexWrap: 'wrap', gap: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={16} />
                  {property.locationLabel}
                </span>
                <a
                  href={buildGoogleMapsUrl(property.lat, property.lng, property.locationLabel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#e5a93b', fontSize: '0.86rem', fontWeight: 600, textDecoration: 'none' }}
                >
                  Open in Google Maps <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div className="pd-price-card">
              <div className="pd-price-card__label">Price</div>
              <div className="pd-price-card__value">{property.pricePkr}</div>
              {branch && <div className="pd-price-card__meta">{branch.name} · {branch.managerName}</div>}
              <div style={{ display: 'grid', gap: 8 }}>
                <button className="btn btn--accent" style={{ width: '100%' }} onClick={() => onInquire(property)}>
                  <MessageCircle size={16} />
                  WhatsApp Inquiry
                </button>
                {onToggleSave && (
                  <button
                    type="button"
                    className="btn btn--outline-light btn--sm"
                    style={{ width: '100%' }}
                    onClick={() => onToggleSave(property.id)}
                  >
                    <Heart size={15} fill={isSaved ? '#e5a93b' : 'none'} color={isSaved ? '#e5a93b' : 'currentColor'} />
                    {isSaved ? 'Saved in Shortlist' : 'Save to Shortlist'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Smart 4-card key specs strip (Plot vs House) */}
      <div className="wrap pd-specs-wrap">
        <div className="pd-specs-grid">
          <div className="pd-spec-card">
            <Maximize2 size={18} />
            <div>
              <div className="pd-spec-card__label">Plot Size</div>
              <div className="pd-spec-card__value">{property.sizeLabel}</div>
            </div>
          </div>

          {plot ? (
            <>
              <div className="pd-spec-card">
                <Layers size={18} />
                <div>
                  <div className="pd-spec-card__label">Dimensions</div>
                  <div className="pd-spec-card__value">{property.dimensions || 'Standard'}</div>
                </div>
              </div>
              <div className="pd-spec-card">
                <Compass size={18} />
                <div>
                  <div className="pd-spec-card__label">Facing</div>
                  <div className="pd-spec-card__value">{property.facing || 'Open'}</div>
                </div>
              </div>
              <div className="pd-spec-card">
                <Route size={18} />
                <div>
                  <div className="pd-spec-card__label">Road Width</div>
                  <div className="pd-spec-card__value">{property.roadWidth || 'Main Road'}</div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="pd-spec-card">
                <BedDouble size={18} />
                <div>
                  <div className="pd-spec-card__label">Bedrooms</div>
                  <div className="pd-spec-card__value">{property.bedrooms}</div>
                </div>
              </div>
              <div className="pd-spec-card">
                <Bath size={18} />
                <div>
                  <div className="pd-spec-card__label">Bathrooms</div>
                  <div className="pd-spec-card__value">{property.bathrooms}</div>
                </div>
              </div>
              <div className="pd-spec-card">
                <Car size={18} />
                <div>
                  <div className="pd-spec-card__label">Parking</div>
                  <div className="pd-spec-card__value">{property.garages} Cars</div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Organized Overview & Highlights */}
      <div className="wrap pd-info-grid">
        <div className="pd-box">
          <h2 className="pd-box__title">Overview</h2>
          <p className="pd-box__text">{property.summary}</p>
        </div>

        {property.highlights.length > 0 && (
          <div className="pd-box">
            <h2 className="pd-box__title">Key Features</h2>
            <ul className="pd-highlights-list">
              {property.highlights.map((h) => (
                <li key={h}>
                  <Check size={16} />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Structured Property Facts (Storeys, Dimensions, Facing, Road, Furnishing, Possession) */}
      {factItems.length > 0 && (
        <div className="wrap" style={{ marginBottom: 42 }}>
          <div className="pd-box">
            <h2 className="pd-box__title">Property Details</h2>
            <div className="pd-facts-grid">
              {factItems.map((fact) => (
                <div key={fact.label} className="pd-fact-item">
                  <div className="pd-fact-label">{fact.label}</div>
                  <div className="pd-fact-value">{fact.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Room-by-Room Video Walkthrough with Floor / Storey Filter Tabs */}
      <section className="pd-videos-section">
        <div className="wrap">
          <div className="pd-videos-head">
            <h2 className="display-h2" style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)' }}>
              {plot ? 'Site Video Tour' : 'Room-by-Room Videos'}
            </h2>

            {floorList.length > 1 && (
              <div className="pd-floor-tabs" role="tablist" aria-label="Filter videos by floor">
                <button
                  type="button"
                  className={`floor-tab ${selectedFloor === 'all' ? 'floor-tab--active' : ''}`}
                  onClick={() => { setSelectedFloor('all'); setActiveIdx(0); }}
                >
                  All Floors ({allRooms.length})
                </button>
                {floorList.map((floor) => {
                  const count = allRooms.filter((r) => (r.floorLabel || '').trim() === floor).length;
                  return (
                    <button
                      key={floor}
                      type="button"
                      className={`floor-tab ${selectedFloor === floor ? 'floor-tab--active' : ''}`}
                      onClick={() => { setSelectedFloor(floor); setActiveIdx(0); }}
                    >
                      {floor} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {rooms.length > 1 && (
              <div className="pd-room-pills">
                {rooms.map((r, idx) => (
                  <button
                    key={r.id}
                    className={`room-pill ${idx === activeIdx ? 'room-pill--active' : ''}`}
                    onClick={() => document.getElementById(`room-${r.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                  >
                    {r.roomName.replace(/^Room \d+\s*·\s*/i, '')}
                  </button>
                ))}
              </div>
            )}
          </div>

          {allRooms.length === 0 ? (
            <div className="pd-box" style={{ textAlign: 'center', padding: 40 }}>
              <img
                src={property.coverImage}
                alt={property.title}
                style={{ maxHeight: 400, width: '100%', objectFit: 'cover', borderRadius: 12, marginBottom: 18 }}
              />
              <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
                {plot
                  ? 'Site video tour will be uploaded soon. Message on WhatsApp for a live location pin & visit.'
                  : 'Room videos will be uploaded soon. Message on WhatsApp for a live tour.'}
              </p>
            </div>
          ) : (
            <div className="pd-rooms-list">
              {rooms.map((room, idx) => (
                <RoomVideoRow
                  key={room.id}
                  room={room}
                  index={idx}
                  isActive={idx === activeIdx}
                  muted={muted}
                  onToggleMute={() => setMuted((m) => !m)}
                  onAskAboutRoom={() => onInquire(property, `${room.floorLabel ? room.floorLabel + ' - ' : ''}${room.roomName}`)}
                />
              ))}
            </div>
          )}

          {ytFullId && (
            <div style={{ marginTop: 40 }}>
              <h3 className="display-h3" style={{ marginBottom: 16 }}>Full Property Walkthrough</h3>
              <div className="room-player-box">
                <iframe
                  src={`https://www.youtube.com/embed/${ytFullId}?rel=0&modestbranding=1`}
                  title="Full Property Walkthrough"
                  style={{ width: '100%', height: '100%', border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
