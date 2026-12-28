import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { Branch, Property, SiteContent } from '../types';
import { submitInquiry } from '../lib/api';
import { openWhatsappRedirect } from '../lib/whatsapp';

interface Props {
  mode: 'live' | 'local';
  content: SiteContent;
  branches: Branch[];
  property?: Property | null;
  roomContext?: string;
  onClose: () => void;
}

export const InquiryModal: React.FC<Props> = ({ mode, content, branches, property, roomContext, onClose }) => {
  const startedAtRef = useRef<number>(Date.now());
  const idempotencyRef = useRef<string>(crypto.randomUUID());

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branchId, setBranchId] = useState(property?.branchId || branches[0]?.id || '');
  const [inquiryType, setInquiryType] = useState(property ? 'site_visit' : 'general');
  const [preferredDate, setPreferredDate] = useState('');
  const [message, setMessage] = useState(
    property
      ? `Assalam-o-Alaikum, I want details about ${property.title} (${property.pricePkr})${roomContext ? ` — specifically ${roomContext}` : ''}.`
      : 'Assalam-o-Alaikum, I am looking for a property in Faisalabad.'
  );
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cooldownSec, setCooldownSec] = useState(0);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  const targetBranch = branches.find((b) => b.id === branchId);
  const whatsappTarget = targetBranch?.whatsapp || content.primaryWhatsapp;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSec > 0) return;
    setError('');
    setSubmitting(true);

    const res = await submitInquiry(mode, {
      propertyId: property?.id || '',
      propertyTitle: property?.title || '',
      branchId,
      fullName,
      phone,
      inquiryType,
      preferredDate,
      message,
      website_url: honeypot,
      form_started_at: startedAtRef.current,
      idempotencyKey: idempotencyRef.current
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Please check your details and try again.');
      if (res.retryAfterSec) setCooldownSec(res.retryAfterSec);
      return;
    }

    setSent(true);
    const waText = [
      `Assalam-o-Alaikum ${content.brandName},`,
      `Name: ${fullName}`,
      `Phone: ${phone}`,
      property ? `Property: ${property.title} (${property.pricePkr})` : '',
      roomContext ? `Room: ${roomContext}` : '',
      preferredDate ? `Preferred Visit Date: ${preferredDate}` : '',
      `Message: ${message}`
    ].filter(Boolean).join('\n');

    openWhatsappRedirect(whatsappTarget, waText);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <span className="eyebrow">WhatsApp-First Inquiry</span>
            <h3 className="display-h3">{property ? 'Schedule a Visit' : 'Connect With an Advisor'}</h3>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 0, cursor: 'pointer', padding: 4 }} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {sent ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <CheckCircle2 size={46} color="var(--status-avail)" style={{ margin: '0 auto 12px' }} />
            <h4 className="display-h3" style={{ marginBottom: 8 }}>Inquiry Saved & WhatsApp Opened</h4>
            <p style={{ color: 'var(--ink-soft)', fontSize: '0.92rem', margin: '0 0 22px' }}>
              Your message has been logged in the Owner Panel for follow-up. If WhatsApp did not open automatically, click below.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                className="btn btn--accent"
                onClick={() => openWhatsappRedirect(whatsappTarget, message)}
              >
                <MessageCircle size={16} />
                Open WhatsApp
              </button>
              <button className="btn btn--outline" onClick={onClose}>Close</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            {/* Hidden spam honeypot */}
            <input
              type="text"
              name="website_url"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
            />

            <div className="form-grid-2">
              <div>
                <label className="field-label">Full Name *</label>
                <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
              </div>
              <div>
                <label className="field-label">Phone / WhatsApp *</label>
                <input className="input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX-XXXXXXX" />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Branch</label>
                <select className="select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">Inquiry Type</label>
                <select className="select" value={inquiryType} onChange={(e) => setInquiryType(e.target.value)}>
                  <option value="site_visit">Book Site Visit</option>
                  <option value="question">Price / Details Question</option>
                  <option value="video_request">Request Extra Room Video</option>
                  <option value="general">General Advisory</option>
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Preferred Visit Date (Optional)</label>
              <input type="date" className="input" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
            </div>

            <div>
              <label className="field-label">Message *</label>
              <textarea className="textarea" required value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>

            {error && (
              <div style={{ background: 'var(--status-sold-bg)', color: 'var(--status-sold)', padding: '10px 12px', borderRadius: 4, fontSize: '0.85rem' }}>
                {error}
                {cooldownSec > 0 && ` (Try again in ${cooldownSec}s)`}
              </div>
            )}

            <button className="btn btn--primary" type="submit" disabled={submitting || cooldownSec > 0}>
              <MessageCircle size={16} />
              {cooldownSec > 0 ? `Wait ${cooldownSec}s` : submitting ? 'Saving & Opening WhatsApp...' : 'Send & Open WhatsApp'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
