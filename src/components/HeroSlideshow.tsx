import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { SiteContent } from '../types';

interface Props {
  content: SiteContent;
  onExplore: () => void;
  onWhatsapp: () => void;
}

export const HeroSlideshow: React.FC<Props> = ({ content, onExplore, onWhatsapp }) => {
  const slides = content.heroSlides.length > 0 ? content.heroSlides : [];
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const current = slides[active] || slides[0];
  if (!current) return null;

  return (
    <section className="hero" aria-label="Featured showcase">
      {slides.map((slide, idx) => (
        <div
          key={slide.id}
          className={`hero__media ${idx === active ? 'hero__media--active' : ''}`}
        >
          {slide.videoUrl ? (
            <video
              src={slide.videoUrl}
              poster={slide.imageUrl}
              autoPlay
              muted
              loop
              playsInline
            />
          ) : (
            <img src={slide.imageUrl} alt={slide.headline} />
          )}
        </div>
      ))}

      <div className="hero__scrim" />

      <div className="hero__content">
        <div className="wrap">
          <div className="hero__inner">
            <span className="eyebrow eyebrow--light">{current.eyebrow}</span>
            <h1 className="display-h1">{current.headline}</h1>
            <p className="hero__sub">{current.subline}</p>

            <div className="hero__buttons">
              <button className="btn btn--light" onClick={onExplore}>
                {current.ctaLabel}
                <ArrowRight size={16} />
              </button>
              <button className="btn btn--outline-light" onClick={onWhatsapp}>
                <MessageCircle size={16} />
                {content.heroSecondaryCta}
              </button>
            </div>
          </div>

          <div className="hero__controls">
            <div className="hero__dots" role="tablist" aria-label="Hero slides">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={idx === active}
                  aria-label={`Slide ${idx + 1}`}
                  className={`hero__dot ${idx === active ? 'hero__dot--active' : ''}`}
                  onClick={() => setActive(idx)}
                />
              ))}
            </div>
            <div className="hero__meta">
              {String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')} · {content.officeCity}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
