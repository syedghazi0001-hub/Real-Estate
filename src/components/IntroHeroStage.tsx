import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Property, SiteContent } from '../types';

interface Props {
  content: SiteContent;
  properties: Property[];
  onSelectProperty: (property: Property) => void;
  onExplore: () => void;
  onWhatsapp: () => void;
}

/**
 * One-time Intro Marquee -> Hero "Emerge From Within":
 * - On first page load, bigger full-bleed marquee tiles fill the screen.
 * - As you scroll once, tiles zoom + blur away and the Hero emerges from within.
 * - Once the transition finishes, tiles are permanently removed from the scroll flow
 *   so scrolling back up always lands on the Hero section (never back to tiles).
 */
export const IntroHeroStage: React.FC<Props> = ({
  content,
  properties,
  onSelectProperty,
  onExplore,
  onWhatsapp
}) => {
  const stageRef = useRef<HTMLElement | null>(null);
  const [tilesDone, setTilesDone] = useState(false);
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

  useEffect(() => {
    if (content.heroMode === 'video' || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [content.heroMode, slides.length]);

  useEffect(() => {
    if (tilesDone) return;
    let rafId = 0;

    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = stageRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(Math.max(0, -rect.top), maxScroll);
        const p = passed / maxScroll;
        setProgress(p);

        // Once user finishes scrolling into the Hero, lock Hero permanently at top
        if (p >= 0.98) {
          setTilesDone(true);
          const remainingOffset = Math.max(0, window.scrollY - maxScroll);
          window.scrollTo({ top: remainingOffset, behavior: 'auto' });
        }
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, [tilesDone]);

  const headlineLines = (content.heroHeadline || 'Serious homes,\nzero noise.').split('\n');
  const isSingleVideo = content.heroMode === 'video' && Boolean(content.heroSingleVideoUrl.trim());

  const renderHeroInner = () => (
    <>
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
    </>
  );

  // After initial reveal, Hero is permanently at the top of the page (no tiles when scrolling up)
  if (tilesDone) {
    return (
      <section id="hero" className="hero-locked" aria-label="Featured showcase">
        {renderHeroInner()}
      </section>
    );
  }

  const tileScale = 1 + progress * 0.34;
  const tileBlur = progress * 14;
  const tileOpacity = Math.max(0, 1 - progress * 1.25);

  const heroProgress = Math.min(1, Math.max(0, (progress - 0.08) / 0.8));
  const heroScale = 0.86 + heroProgress * 0.14;
  const heroOpacity = Math.min(1, heroProgress * 1.15);
  const heroBlur = Math.max(0, (1 - heroProgress) * 6);

  const renderTile = (prop: Property, key: string) => (
    <button
      key={key}
      type="button"
      className="marquee-tile"
      onClick={() => onSelectProperty(prop)}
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
    <section ref={stageRef} id="hero" className="intro-hero-stage" aria-label="Featured showcase">
      <div className="intro-hero-stage__sticky">
        <div
          className="stage-hero"
          style={{
            opacity: heroOpacity,
            transform: `scale(${heroScale.toFixed(3)})`,
            filter: heroBlur > 0.2 ? `blur(${heroBlur.toFixed(1)}px)` : 'none',
            pointerEvents: heroOpacity > 0.4 ? 'auto' : 'none'
          }}
        >
          {renderHeroInner()}
        </div>

        <div
          className="stage-tiles"
          style={{
            transform: `scale(${tileScale.toFixed(3)})`,
            filter: tileBlur > 0.2 ? `blur(${tileBlur.toFixed(1)}px)` : 'none',
            opacity: tileOpacity,
            pointerEvents: tileOpacity > 0.2 ? 'auto' : 'none'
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
      </div>
    </section>
  );
};
