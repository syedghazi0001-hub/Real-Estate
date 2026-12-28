import React, { useEffect, useRef, useState } from 'react';
import { StatItem } from '../types';

interface Props {
  stats: StatItem[];
}

function parseNumericValue(raw: string): { target: number; suffix: string; decimals: number } | null {
  const match = raw.match(/^([\d.,]+)(.*)$/);
  if (!match) return null;
  const numStr = match[1].replace(/,/g, '');
  const target = parseFloat(numStr);
  if (Number.isNaN(target)) return null;
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  return { target, suffix: match[2], decimals };
}

const AnimatedStat: React.FC<{ item: StatItem; runId: number; delayMs: number }> = ({ item, runId, delayMs }) => {
  const parsed = parseNumericValue(item.value);
  const [display, setDisplay] = useState(item.value);

  useEffect(() => {
    if (!parsed || runId === 0) return;
    let rafId = 0;
    let timeoutId = 0;

    timeoutId = window.setTimeout(() => {
      const duration = 950;
      const start = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        // Smooth ease-out cubic
        const eased = 1 - Math.pow(1 - t, 3);
        const current = parsed.target * eased;
        const formatted = parsed.decimals > 0
          ? current.toFixed(parsed.decimals)
          : String(Math.round(current));
        setDisplay(`${formatted}${parsed.suffix}`);
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplay(item.value);
        }
      };

      rafId = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      cancelAnimationFrame(rafId);
    };
  }, [runId, item.value, delayMs]);

  return (
    <div className={`stat-cell ${runId > 0 ? 'stat-cell--visible' : ''}`} style={{ transitionDelay: `${delayMs}ms` }}>
      <div className="stat-value">{display}</div>
      <div className="stat-label">{item.label}</div>
    </div>
  );
};

export const StatsStrip: React.FC<Props> = ({ stats }) => {
  const stripRef = useRef<HTMLElement | null>(null);
  const [runId, setRunId] = useState(0);

  // Re-triggers animation EVERY time user scrolls into the Stats section (up or down)
  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRunId((id) => id + 1);
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={stripRef} className="stats-strip" aria-label="Key figures">
      <div className="wrap">
        <div className="stats-grid">
          {stats.map((item, idx) => (
            <AnimatedStat key={item.id} item={item} runId={runId} delayMs={idx * 90} />
          ))}
        </div>
      </div>
    </section>
  );
};
