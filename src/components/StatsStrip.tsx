import React from 'react';
import { StatItem } from '../types';

interface Props {
  stats: StatItem[];
}

export const StatsStrip: React.FC<Props> = ({ stats }) => {
  return (
    <section className="stats-strip" aria-label="Key figures">
      <div className="wrap">
        <div className="stats-grid">
          {stats.map((item) => (
            <div key={item.id} className="stat-cell">
              <div className="stat-value">{item.value}</div>
              <div className="stat-label">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
