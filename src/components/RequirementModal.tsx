import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { Branch, SiteContent } from '../types';
import { submitInquiry } from '../lib/api';
import { openWhatsappRedirect } from '../lib/whatsapp';

interface Props {
  mode: 'live' | 'local';
  content: SiteContent;
  branches: Branch[];
  initialArea?: string;
  initialBudget?: string;
  onClose: () => void;
}

export const RequirementModal: React.FC<Props> = ({
  mode,
  content,
  branches,
  initialArea = '',
  initialBudget = '',
  onClose
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(initialArea);
  const [purpose, setPurpose] = useState<'sale' | 'rent'>('sale');
  const [budget, setBudget] = useState(initialBudget);
  const [size, setSize] = useState('10 Marla');
  const [stories, setStories] = useState('Double Storey');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [formStartedAt] = useState(() => Date.now());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !phone.trim() || !area.trim()) {
      setError('Please enter your name, phone number, and preferred area.');
      return;
    }

    setSubmitting(true);
    const summaryMsg = [
      `[BUYER REQUIREMENT]`,
      `Purpose: ${purpose === 'sale' ? 'Buy' : 'Rent'}`,
      `Preferred Area: ${area.trim()}`,
      `Budget: ${budget.trim() || 'Flexible'}`,
      `Size: ${size}`,
      `Storeys / Type: ${stories}`,
      notes.trim() ? `Notes: ${notes.trim()}` : ''
    ]
      .filter(Boolean)
      .join(' | ');

    const res = await submitInquiry(mode, {
      propertyId: '',
      propertyTitle: `Requirement: ${size} in ${area.trim()}`,
      branchId: branches[0]?.id || '',
      fullName: fullName.trim(),
      phone: phone.trim(),
      inquiryType: 'requirement',
      preferredDate: '',
      message: summaryMsg,
      form_started_at: formStartedAt,
      idempotencyKey: `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not submit requirement.');
      return;
    }

    setSubmitted(true);
  };

  const openWa = () => {
    const msg = `Assalam-o-Alaikum, I posted a property requirement on ${content.brandName}:\n• Name: ${fullName}\n• Phone: ${phone}\n• Purpose: ${purpose === 'sale' ? 'Buy' : 'Rent'}\n• Area: ${area}\n• Budget: ${budget || 'Flexible'}\n• Size: ${size} (${stories})${notes ? `\n• Notes: ${notes}` : ''}`;
    openWhatsappRedirect(content.primaryWhatsapp, msg);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>Buyer Requirement</span>
            <h3 className="display-h3" style={{ fontSize: '1.35rem' }}>Post Your Requirement</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '18px 0' }}>
            <CheckCircle2 size={44} color="#155c3c" style={{ marginBottom: 12 }} />
            <h4 className="display-h3" style={{ fontSize: '1.25rem', marginBottom: 8 }}>Requirement Received!</h4>
            <p style={{ color: 'var(--ink-soft)', marginBottom: 20, fontSize: '0.92rem' }}>
              Our team will match your preferred area and budget and contact you with matching options.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--accent btn--sm" onClick={openWa}>
                <MessageCircle size={15} /> Send on WhatsApp Too
              </button>
              <button type="button" className="btn btn--outline btn--sm" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
            {error && (
              <div style={{ background: '#fdecec', color: '#9c2720', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
                {error}
              </div>
            )}

            <div className="form-grid-2">
              <div>
                <label className="field-label">Your Name *</label>
                <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Ali Raza" />
              </div>
              <div>
                <label className="field-label">Phone / WhatsApp *</label>
                <input className="input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0300-1234567" />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Preferred Area / Society *</label>
                <input className="input" required value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Canal Road, DHA, Dhamama..." />
              </div>
              <div>
                <label className="field-label">Budget (PKR)</label>
                <input className="input" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 3.5 Cr or 1.5 Lac/mo" />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <div>
                <label className="field-label">Purpose</label>
                <select className="select" value={purpose} onChange={(e) => setPurpose(e.target.value as 'sale' | 'rent')}>
                  <option value="sale">Buy</option>
                  <option value="rent">Rent</option>
                </select>
              </div>
              <div>
                <label className="field-label">Size</label>
                <select className="select" value={size} onChange={(e) => setSize(e.target.value)}>
                  <option value="5 Marla">5 Marla</option>
                  <option value="7 Marla">7 Marla</option>
                  <option value="10 Marla">10 Marla</option>
                  <option value="12 Marla">12 Marla</option>
                  <option value="1 Kanal">1 Kanal</option>
                  <option value="2 Kanal+">2 Kanal+</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
              <div>
                <label className="field-label">Storeys / Type</label>
                <select className="select" value={stories} onChange={(e) => setStories(e.target.value)}>
                  <option value="Single Storey">Single Storey</option>
                  <option value="Double Storey">Double Storey</option>
                  <option value="Residential Plot">Residential Plot</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Any">Any</option>
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Extra Requirements (Optional)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 72 }}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Corner, park facing, near main road, urgent transfer..."
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button type="submit" className="btn btn--primary" style={{ flex: 1 }} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Post Requirement'}
              </button>
              <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
