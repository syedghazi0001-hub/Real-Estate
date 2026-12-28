import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Property, SiteContent } from '../types';

const INTRO_SESSION_KEY = 'fre_intro_seen_v1';

interface Props {
  content: SiteContent;
  properties: Property[];
  onSelectProperty: (property: Property) => void;
  onExplore: () => void;
  onWhatsapp: () => void;
}

/**
 * Normal Hero + One-Time Fixed Tile Intro Overlay:
 * - Hero always sits naturally at the top of the page (zero scroll height shift, zero ugly jump).
 * - On the FIRST load of a browser tab, a fixed full-viewport tile wall covers the screen.
 * - Scrolling or swiping zooms, blurs, and fades the tiles away smoothly, revealing the Hero underneath.
 * - Once dismissed, it is saved in sessionStorage so clicking the logo or Back button
 *   NEVER shows the tiles again in that tab.
 */
export const IntroHeroStage: React.FC<Props> = ({
  content,
  properties,
  onSelectProperty,
  onExplore,
  onWhatsapp
}) => {
  const [tilesDone, setTilesDone] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);
  const slides = content.heroSlides.length > 0 ? content.heroSlides : [];
  const [activeSlide, setActiveSlide] = useState(0);

  const rowItems = useMemo(() => {
    const base = properties.length > 0 ? properties : [];
    const filled = base.length >= 4 ? [...base, ...base, ...base] : [...base, ...base, ...base, ...base];
    return {
      row1: filled,
      row2: [...filled].reverse(),
      row3: [...filled.slice(2), ...filled.slice(0, 2)]
    };
  }, [properties]);

  // Auto-advance hero slideshow
  useEffect(() => {
    if (content.heroMode === 'video' || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [content.heroMode, slides.length]);

  // Smooth one-time reveal driven by scroll wheel / touch without shifting page height
  useEffect(() => {
    if (tilesDone) return;

    let current = 0;
    let dismissed = false;
    let touchStartY = 0;

    const finishIntro = () => {
      if (dismissed) return;
      dismissed = true;
      try {
        sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      } catch {}
      setProgress(1);
      window.setTimeout(() => {
        setTilesDone(true);
      }, 280);
    };

    const advanceBy = (delta: number) => {
      if (dismissed) return;
      current = Math.min(1, Math.max(0, current + delta));
      setProgress(current);
      if (current >= 0.99) {
        finishIntro();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (dismissed) return;
      if (e.deltaY > 0) {
        e.preventDefault();
        advanceBy(e.deltaY / 420);
      } else if (current > 0) {
        e.preventDefault();
        advanceBy(e.deltaY / 420);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY || 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dismissed) return;
      const y = e.touches[0]?.clientY || 0;
      const dy = touchStartY - y;
      touchStartY = y;
      if (dy > 0) {
        e.preventDefault();
        advanceBy(dy / 260);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (dismissed) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        finishIntro();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [tilesDone]);

  const headlineLines = (content.heroHeadline || 'Serious homes,\nzero noise.').split('\n');
  const isSingleVideo = content.heroMode === 'video' && Boolean(content.heroSingleVideoUrl.trim());

  const tileScale = 1 + progress * 0.28;
  const tileBlur = progress * 14;
  const tileOpacity = Math.max(0, 1 - progress);

  const renderTile = (prop: Property, key: string) => (
    <button
      key={key}
      type="button"
      className="marquee-tile"
      onClick={() => {
        try {
          sessionStorage.setItem(INTRO_SESSION_KEY, '1');
        } catch {}
        onSelectProperty(prop);
      }}
      aria-label={`View ${prop.title}`}
    >
      <img src={prop.coverImage} alt={prop.title} loading="eager" />
      <div className="marquee-tile__scrim" />
      <div className="marquee-tile__info">
        <div className="marquee-tile__size">{prop.sizeLabel}</div>
        <div className="marquee-tile__title">{prop.title}</div>
        <div className="marquee-tile__price">{prop.pricePkr}</div>
      </div>
    </button>
  );

  return (
    <>
      {/* Hero always lives cleanly at the top of the document — smooth natural scroll to next sections */}
      <section id="hero" className="hero-clean" aria-label="Featured showcase">
        {isSingleVideo ? (
          <div className="hero__media hero__media--active">
            <video
              src={content.heroSingleVideoUrl}
              poster={slides[0]?.imageUrl || '/images/hero-1.jpg'}
              autoPlay
              muted
              loop
              playsInline
            />
          </div>
        ) : (
          slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`hero__media ${idx === activeSlide ? 'hero__media--active' : ''}`}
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
          ))
        )}

        <div className="hero__scrim" />

        <div className="hero__content--centered">
          <div className="wrap">
            <div className="hero__center-stack">
              <h1 className="hero__bold-title">
                {headlineLines.map((line, i) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < headlineLines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </h1>

              <div className="hero__buttons">
                <button className="btn btn--light" onClick={onExplore}>
                  Explore Properties
                  <ArrowRight size={16} />
                </button>
                <button className="btn btn--outline-light" onClick={onWhatsapp}>
                  <MessageCircle size={16} />
                  {content.heroSecondaryCta}
                </button>
              </div>
            </div>

            {!isSingleVideo && slides.length > 1 && (
              <div className="hero__controls--centered">
                <div className="hero__dots" role="tablist" aria-label="Hero slides">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      role="tab"
                      aria-selected={idx === activeSlide}
                      aria-label={`Slide ${idx + 1}`}
                      className={`hero__dot ${idx === activeSlide ? 'hero__dot--active' : ''}`}
                      onClick={() => setActiveSlide(idx)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fixed one-time marquee overlay — zero DOM height shift when it disappears */}
      {!tilesDone && (
        <div
          className="intro-overlay"
          style={{
            transform: `scale(${tileScale.toFixed(3)})`,
            filter: tileBlur > 0.2 ? `blur(${tileBlur.toFixed(1)}px)` : 'none',
            opacity: tileOpacity,
            pointerEvents: tileOpacity > 0.15 ? 'auto' : 'none'
          }}
        >
          <div className="marquee-rows">
            <div className="marquee-track marquee-track--right">
              {rowItems.row1.map((p, i) => renderTile(p, `r1-${p.id}-${i}`))}
            </div>
            <div className="marquee-track marquee-track--left">
              {rowItems.row2.map((p, i) => renderTile(p, `r2-${p.id}-${i}`))}
            </div>
            <div className="marquee-track marquee-track--right-slow">
              {rowItems.row3.map((p, i) => renderTile(p, `r3-${p.id}-${i}`))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
