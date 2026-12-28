import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bath, BedDouble, Car, Check, MapPin, MessageCircle, Play, Volume2, VolumeX } from 'lucide-react';
import { Branch, Property, RoomVideo, SiteContent } from '../types';
import { extractYoutubeId } from '../lib/storageRouter';

interface Props {
  content: SiteContent;
  property: Property;
  branch?: Branch;
  onBack: () => void;
  onInquire: (property: Property, roomContext?: string) => void;
}

const RoomVideoCard: React.FC<{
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

  return (
    <div id={`room-${room.id}`} data-room-idx={index} className="room-section">
      <div className="room-player-box">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
            title={room.roomName}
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
              {muted ? 'Muted' : 'Sound On'}
            </button>
          </>
        ) : (
          <>
            <img src={room.posterUrl} alt={room.roomName} />
            <div className="room-player-overlay">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge" style={{ background: 'rgba(13,13,12,0.78)', color: '#fff' }}>
                  Video {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.92)',
                    color: '#11110f',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}
                >
                  <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />
                </div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>Video coming soon</div>
              </div>
            </div>
          </>
        )}
      </div>

      <div>
        <h3 className="display-h3" style={{ fontSize: '1.75rem', marginBottom: 10 }}>{room.roomName}</h3>
        {room.description && (
          <p style={{ color: 'var(--ink-soft)', margin: '0 0 22px', fontSize: '0.96rem', lineHeight: 1.65 }}>
            {room.description}
          </p>
        )}
        <button className="btn btn--primary btn--sm" onClick={onAskAboutRoom}>
          <MessageCircle size={15} />
          Ask About This Room
        </button>
      </div>
    </div>
  );
};

export const PropertyDetailView: React.FC<Props> = ({ content, property, branch, onBack, onInquire }) => {
  const rooms = property.rooms || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [property.id]);

  useEffect(() => {
    if (rooms.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-room-idx') || 0);
            setActiveIdx(idx);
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

  return (
    <div>
      <section className="detail-hero">
        <div className="wrap">
          <button
            className="btn btn--outline-light btn--sm"
            style={{ marginBottom: 24 }}
            onClick={onBack}
          >
            <ArrowLeft size={15} />
            Back
          </button>

          <div className="detail-hero__grid">
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <span className={`badge badge--tone-${categoryTone}`}>{categoryLabel}</span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                  For {property.purpose}
                </span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                  {property.sizeLabel}
                </span>
              </div>

              <h1 className="display-h1" style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.6rem)' }}>
                {property.title}
              </h1>

              <div className="detail-specs-row">
                <span><MapPin size={16} /> {property.locationLabel}</span>
                <span><BedDouble size={16} /> {property.bedrooms} Bedrooms</span>
                <span><Bath size={16} /> {property.bathrooms} Bathrooms</span>
                <span><Car size={16} /> {property.garages} Parking</span>
              </div>
            </div>

            <div className="detail-price-box">
              <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 700 }}>
                Price
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.25rem', fontWeight: 800, margin: '6px 0 12px' }}>
                {property.pricePkr}
              </div>
              {branch && (
                <div style={{ fontSize: '0.84rem', color: 'var(--dark-muted)', marginBottom: 16 }}>
                  {branch.name} · {branch.managerName}
                </div>
              )}
              <button className="btn btn--accent" style={{ width: '100%' }} onClick={() => onInquire(property)}>
                <MessageCircle size={16} />
                WhatsApp Inquiry
              </button>
            </div>
          </div>
        </div>
      </section>

      {rooms.length > 0 && (
        <div className="room-nav-pills">
          <div className="wrap room-nav-pills__inner">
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
        </div>
      )}

      <div className="wrap">
        <div className="detail-overview-grid">
          <div>
            <h2 className="display-h3" style={{ marginBottom: 12 }}>Details</h2>
            <p style={{ color: 'var(--ink-soft)', margin: 0, maxWidth: 660, lineHeight: 1.7 }}>
              {property.summary}
            </p>
          </div>

          {property.highlights.length > 0 && (
            <div>
              <h2 className="display-h3" style={{ marginBottom: 12 }}>Highlights</h2>
              <ul className="detail-highlights">
                {property.highlights.map((h) => (
                  <li key={h}>
                    <Check size={16} color="var(--accent-dark)" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {rooms.length === 0 ? (
          <div style={{ padding: '56px 0' }}>
            <div className="panel-card" style={{ textAlign: 'center', padding: 40 }}>
              <img src={property.coverImage} alt={property.title} style={{ maxHeight: 420, margin: '0 auto 20px', borderRadius: 12, objectFit: 'cover' }} />
              <p style={{ color: 'var(--ink-soft)', margin: 0 }}>
                Room videos will be added soon. Message us on WhatsApp for a live walkthrough.
              </p>
            </div>
          </div>
        ) : (
          rooms.map((room, idx) => (
            <RoomVideoCard
              key={room.id}
              room={room}
              index={idx}
              isActive={idx === activeIdx}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              onAskAboutRoom={() => onInquire(property, room.roomName)}
            />
          ))
        )}

        {ytFullId && (
          <div style={{ padding: '56px 0' }}>
            <h3 className="display-h3" style={{ marginBottom: 18 }}>Full Property Video</h3>
            <div className="room-player-box">
              <iframe
                src={`https://www.youtube.com/embed/${ytFullId}?rel=0&modestbranding=1`}
                title="Full Property Video"
                style={{ width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
