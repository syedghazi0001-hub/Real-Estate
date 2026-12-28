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
 * Combined Intro Marquee + Hero Stage:
 * Both layers live inside the exact same sticky 100svh viewport.
 * As you scroll through the 175vh wrapper, the bigger full-bleed marquee tiles
 * zoom in, blur, and fade away while the Hero emerges from within them.
 */
export const IntroHeroStage: React.FC<Props> = ({
  content,
  properties,
  onSelectProperty,
  onExplore,
  onWhatsapp
}) => {
  const stageRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const slides = content.heroSlides.length > 0 ? content.heroSlides : [];
  const [activeSlide, setActiveSlide] = useState(0);

  // Repeat tiles so wide screens never show an empty gap
  const rowItems = useMemo(() => {
    const base = properties.length > 0 ? properties : [];
    const filled = base.length >= 4 ? [...base, ...base, ...base] : [...base, ...base, ...base, ...base];
    const row1 = filled;
    const row2 = [...filled].reverse();
    const row3 = [...filled.slice(2), ...filled.slice(0, 2)];
    return { row1, row2, row3 };
  }, [properties]);

  // Auto-advance slideshow only when in slideshow mode
  useEffect(() => {
    if (content.heroMode === 'video' || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [content.heroMode, slides.length]);

  // Drive the "emerge from within" transition on scroll
  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = stageRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(Math.max(0, -rect.top), maxScroll);
        setProgress(passed / maxScroll);
      });
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Tile wall zooms in, blurs, and fades out
  const tileScale = 1 + progress * 0.34;
  const tileBlur = progress * 14;
  const tileOpacity = Math.max(0, 1 - progress * 1.28);

  // Hero emerges smoothly from inside the tile wall
  const heroProgress = Math.min(1, Math.max(0, (progress - 0.08) / 0.82));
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
        <div className="marquee-tile__size">{prop.sizeLabel} · {prop.locationLabel}</div>
        <div className="marquee-tile__title">{prop.title}</div>
        <div className="marquee-tile__price">{prop.pricePkr}</div>
      </div>
    </button>
  );

  const headlineLines = (content.heroHeadline || 'Serious homes,\nzero noise.').split('\n');
  const isSingleVideo = content.heroMode === 'video' && Boolean(content.heroSingleVideoUrl.trim());

  return (
    <section ref={stageRef} id="hero" className="intro-hero-stage" aria-label="Featured showcase">
      <div className="intro-hero-stage__sticky">
        {/* Layer 1: Hero emerging from within */}
        <div
          className="stage-hero"
          style={{
            opacity: heroOpacity,
            transform: `scale(${heroScale.toFixed(3)})`,
            filter: heroBlur > 0.2 ? `blur(${heroBlur.toFixed(1)}px)` : 'none',
            pointerEvents: heroOpacity > 0.4 ? 'auto' : 'none'
          }}
        >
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
        </div>

        {/* Layer 2: Full-bleed bigger marquee tiles zooming + blurring away */}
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
