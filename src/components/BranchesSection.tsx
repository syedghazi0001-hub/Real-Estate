import React from 'react';
import { Clock, MapPin, MessageCircle, Phone, User } from 'lucide-react';
import { Branch, SiteContent } from '../types';
import { openWhatsappRedirect } from '../lib/whatsapp';

interface Props {
  content: SiteContent;
  branches: Branch[];
}

export const BranchesSection: React.FC<Props> = ({ content, branches }) => {
  return (
    <section id="branches" className="section">
      <div className="wrap">
        <div className="section__head">
          <div className="section__head-copy">
            <span className="eyebrow">{content.branchesEyebrow}</span>
            <h2 className="display-h2">{content.branchesTitle}</h2>
            <p className="section__desc">{content.branchesDescription}</p>
          </div>
        </div>

        <div className="branch-grid">
          {branches.map((branch) => (
            <div key={branch.id} className="branch-card">
              <span className="eyebrow">{branch.area}</span>
              <h3 className="display-h3" style={{ marginBottom: 14 }}>{branch.name}</h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem', color: 'var(--ink-soft)', marginBottom: 22 }}>
                <span style={{ display: 'flex', gap: 8 }}><MapPin size={16} style={{ flexShrink: 0, marginTop: 2 }} /> {branch.address}</span>
                <span style={{ display: 'flex', gap: 8 }}><User size={16} style={{ flexShrink: 0 }} /> Lead: {branch.managerName}</span>
                <span style={{ display: 'flex', gap: 8 }}><Phone size={16} style={{ flexShrink: 0 }} /> {branch.phone}</span>
                <span style={{ display: 'flex', gap: 8 }}><Clock size={16} style={{ flexShrink: 0 }} /> {branch.hours}</span>
              </div>

              <button
                className="btn btn--outline btn--sm"
                style={{ marginTop: 'auto' }}
                onClick={() => openWhatsappRedirect(branch.whatsapp, `Assalam-o-Alaikum, I would like to connect with the ${branch.name} branch (${content.brandName}).`)}
              >
                <MessageCircle size={15} />
                Chat on WhatsApp
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
