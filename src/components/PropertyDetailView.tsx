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
                <span className="badge" style={{ background: 'rgba(23,22,20,0.75)', color: '#fff' }}>
                  Section {String(index + 1).padStart(2, '0')}
                </span>
                {room.durationSec > 0 && (
                  <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>{room.durationSec}s preview slot</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.92)',
                    color: '#171614',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}
                >
                  <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />
                </div>
                <div style={{ fontSize: '0.84rem', lineHeight: 1.35 }}>
                  <div style={{ fontWeight: 600 }}>Room video ready for R2 / B2 link</div>
                  <div style={{ opacity: 0.8 }}>Attach the compressed 1080p MP4 URL inside /dev-panel → Properties.</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div>
        <span className="eyebrow">
          {String(index + 1).padStart(2, '0')} · {room.subtitle || 'Walkthrough Clip'}
        </span>
        <h3 className="display-h3" style={{ fontSize: '1.9rem', marginBottom: 12 }}>{room.roomName}</h3>
        <p style={{ color: 'var(--ink-soft)', margin: '0 0 22px', fontSize: '0.96rem' }}>
          {room.description}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button className="btn btn--primary btn--sm" onClick={onAskAboutRoom}>
            <MessageCircle size={15} />
            Ask About This Room
          </button>
        </div>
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
            Back to {content.brandName}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 0.7fr)', gap: 36, alignItems: 'end' }}>
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <span className={`badge badge--${property.status}`}>{property.status}</span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                  For {property.purpose}
                </span>
                <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                  {property.sizeLabel}
                </span>
              </div>
              <h1 className="display-h1" style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.8rem)' }}>
                {property.title}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, marginTop: 18, color: 'rgba(255,255,255,0.82)', fontSize: '0.92rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><MapPin size={15} /> {property.locationLabel}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><BedDouble size={15} /> {property.bedrooms} Bedrooms</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Bath size={15} /> {property.bathrooms} Baths</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Car size={15} /> {property.garages} Parking</span>
              </div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)', padding: 24, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#d6ba84' }}>
                Demand Price
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', fontWeight: 600, margin: '4px 0 12px' }}>
                {property.pricePkr}
              </div>
              {branch && (
                <div style={{ fontSize: '0.84rem', color: 'var(--dark-muted)', marginBottom: 16 }}>
                  Managed by {branch.name} · {branch.managerName}
                </div>
              )}
              <button className="btn btn--accent" style={{ width: '100%' }} onClick={() => onInquire(property)}>
                <MessageCircle size={16} />
                Book Visit via WhatsApp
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
                {String(idx + 1).padStart(2, '0')} · {r.roomName.replace(/^Room \d+\s*·\s*/i, '')}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="wrap">
        <div style={{ padding: '48px 0 24px', borderBottom: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.6fr)', gap: 36 }}>
          <div>
            <span className="eyebrow">Overview</span>
            <h2 className="display-h2" style={{ fontSize: '2.2rem', marginBottom: 12 }}>Property brief & room-by-room tour</h2>
            <p style={{ color: 'var(--ink-soft)', margin: 0, maxWidth: 680 }}>{property.summary}</p>
          </div>
          <div>
            <span className="eyebrow">Highlights</span>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              {property.highlights.map((h) => (
                <li key={h} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
                  <Check size={15} color="var(--accent-dark)" /> {h}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {rooms.length === 0 ? (
          <div style={{ padding: '56px 0' }}>
            <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
              <img src={property.coverImage} alt={property.title} style={{ maxHeight: 420, margin: '0 auto 20px', borderRadius: 4, objectFit: 'cover' }} />
              <p style={{ color: 'var(--ink-soft)', margin: 0 }}>
                Room-by-room video clips have not been added for this listing yet. Request live WhatsApp videos directly from our advisor.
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
            <span className="eyebrow">Full 4K Walkthrough</span>
            <h3 className="display-h3" style={{ marginBottom: 18 }}>Uninterrupted Full-Property Video (YouTube Unlisted)</h3>
            <div className="room-player-box">
              <iframe
                src={`https://www.youtube.com/embed/${ytFullId}?rel=0&modestbranding=1`}
                title="Full 4K Tour"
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
