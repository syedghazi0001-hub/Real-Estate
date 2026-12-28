import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Property } from '../types';

interface Props {
  properties: Property[];
  brandName: string;
  onSelectProperty: (property: Property) => void;
  onScrollToHero: () => void;
}

export const IntroMarquee: React.FC<Props> = ({ properties, brandName, onSelectProperty, onScrollToHero }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  // Build rich repeating rows so marquee never has an empty gap on wide monitors
  const rowItems = useMemo(() => {
    const base = properties.length > 0 ? properties : [];
    const doubled = [...base, ...base, ...base];
    const row1 = doubled;
    const row2 = [...doubled].reverse();
    const row3 = [...doubled.slice(2), ...doubled.slice(0, 2)];
    return { row1, row2, row3 };
  }, [properties]);

  // Smooth blur + zoom-in scroll transition into the Hero section
  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = sectionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.15);
        const passed = Math.min(Math.max(0, -rect.top), total);
        setProgress(passed / total);
      });
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const scale = 1 + progress * 0.22;
  const blurPx = progress * 10;
  const opacity = Math.max(0, 1 - progress * 1.15);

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

  return (
    <section ref={sectionRef} className="intro-marquee" aria-label="Property gallery showcase">
      <div
        className="intro-marquee__sticky"
        style={{
          transform: `scale(${scale.toFixed(3)})`,
          filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
          opacity: opacity.toFixed(3)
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

        <div className="intro-marquee__center-badge">
          <span className="intro-marquee__kicker">{brandName}</span>
          <button type="button" className="intro-marquee__scroll-btn" onClick={onScrollToHero}>
            Scroll to Enter
            <ChevronDown size={15} />
          </button>
        </div>
      </div>
    </section>
  );
};
