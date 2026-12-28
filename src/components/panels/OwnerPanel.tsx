import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, KeyRound, LogOut, MessageCircle, Trash2 } from 'lucide-react';
import { Branch, Inquiry, InquiryStatus, Property, SiteContent } from '../../types';
import { changeRolePassword, deleteInquiry, fetchInquiries, logoutSession, updateInquiryStatus } from '../../lib/api';
import { openWhatsappRedirect } from '../../lib/whatsapp';

interface Props {
  mode: 'live' | 'local';
  content: SiteContent;
  branches: Branch[];
  properties: Property[];
  onBackHome: () => void;
  onLoggedOut: () => void;
}

export const OwnerPanel: React.FC<Props> = ({ mode, content, branches, properties, onBackHome, onLoggedOut }) => {
  const [tab, setTab] = useState<'leads' | 'inventory' | 'security'>('leads');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');

  useEffect(() => {
    fetchInquiries(mode).then(setInquiries);
  }, [mode]);

  const filtered = useMemo(() => {
    return inquiries.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (branchFilter !== 'all' && i.branchId !== branchFilter) return false;
      return true;
    });
  }, [inquiries, statusFilter, branchFilter]);

  const handleStatusChange = async (id: string, status: InquiryStatus) => {
    setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    await updateInquiryStatus(mode, id, status);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this inquiry permanently?')) return;
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    await deleteInquiry(mode, id);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await changeRolePassword(mode, 'owner', newPass);
    setPassMsg(res.ok ? 'Owner password updated successfully.' : res.error || 'Error updating password.');
    if (res.ok) setNewPass('');
  };

  const handleLogout = async () => {
    await logoutSession(mode);
    onLoggedOut();
  };

  const availableCount = properties.filter((p) => p.status === 'available').length;
  const soldCount = properties.filter((p) => p.status === 'sold').length;
  const newLeadsCount = inquiries.filter((i) => i.status === 'new').length;

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d6ba84', fontWeight: 700 }}>
            Owner Portal
          </div>
          <div className="nav__title" style={{ marginTop: 4 }}>{content.brandName}</div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          <button className={`panel-nav-btn ${tab === 'leads' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('leads')}>
            <MessageCircle size={16} /> Inquiries & Visits ({newLeadsCount})
          </button>
          <button className={`panel-nav-btn ${tab === 'inventory' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('inventory')}>
            Properties Summary
          </button>
          <button className={`panel-nav-btn ${tab === 'security' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('security')}>
            <KeyRound size={16} /> Change Password
          </button>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button className="panel-nav-btn" onClick={onBackHome}><ArrowLeft size={16} /> View Public Site</button>
          <button className="panel-nav-btn" onClick={handleLogout}><LogOut size={16} /> Sign Out</button>
        </div>
      </aside>

      <main className="panel-main">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">New Inquiries</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 700 }}>{newLeadsCount}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Total Inquiries</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 700 }}>{inquiries.length}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Available Listings</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 700 }}>{availableCount}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Sold Listings</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 700 }}>{soldCount}</div>
          </div>
        </div>

        {tab === 'leads' && (
          <div className="panel-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <h2 className="display-h3">Incoming WhatsApp Leads & Questions</h2>
              <div style={{ display: 'flex', gap: 10 }}>
                <select className="select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="visit_scheduled">Visit Scheduled</option>
                  <option value="closed">Closed</option>
                </select>
                <select className="select" style={{ width: 180 }} value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
                  <option value="all">All Branches</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No inquiries match the selected filters.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {filtered.map((item) => (
                  <div key={item.id} style={{ border: '1px solid var(--border)', borderRadius: 4, padding: 16, background: '#fff' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                      <div>
                        <strong>{item.fullName}</strong> · <span style={{ color: 'var(--ink-soft)' }}>{item.phone}</span>
                        {item.propertyTitle && (
                          <span style={{ display: 'block', fontSize: '0.82rem', color: 'var(--accent-dark)', fontWeight: 600 }}>
                            Property: {item.propertyTitle}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <select
                          className="select"
                          style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto' }}
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value as InquiryStatus)}
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="visit_scheduled">Visit Scheduled</option>
                          <option value="closed">Closed</option>
                        </select>
                        <button
                          className="btn btn--accent btn--sm"
                          onClick={() => openWhatsappRedirect(item.phone, `Assalam-o-Alaikum ${item.fullName}, regarding your inquiry on ${content.brandName}${item.propertyTitle ? ` for ${item.propertyTitle}` : ''}:`)}
                        >
                          <MessageCircle size={14} /> WhatsApp
                        </button>
                        <button className="btn btn--outline btn--sm" onClick={() => handleDelete(item.id)} aria-label="Delete inquiry">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: '8px 0 6px', fontSize: '0.9rem', color: 'var(--ink-soft)' }}>{item.message}</p>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      Type: {item.inquiryType} {item.preferredDate ? `· Preferred Date: ${item.preferredDate}` : ''} · {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'inventory' && (
          <div className="panel-card">
            <h2 className="display-h3" style={{ marginBottom: 14 }}>Current Listings Snapshot</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem', margin: '0 0 18px' }}>
              Read-only view for the owner. To add, remove, or update listings and room videos, contact your developer maintenance desk.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {properties.map((p) => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid var(--border)', borderRadius: 4, background: '#fff' }}>
                  <div>
                    <strong>{p.title}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{p.sizeLabel} · {p.locationLabel} · {p.rooms.length} room videos</div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>{p.pricePkr}</span>
                    <span className={`badge badge--${p.status}`}>{p.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="panel-card" style={{ maxWidth: 460 }}>
            <h2 className="display-h3" style={{ marginBottom: 12 }}>Change Owner Password</h2>
            <form onSubmit={handlePasswordChange} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="field-label">New Password (min 8 characters)</label>
                <input type="password" className="input" required minLength={8} value={newPass} onChange={(e) => setNewPass(e.target.value)} />
              </div>
              <button className="btn btn--primary" type="submit">Update Password</button>
              {passMsg && <div style={{ fontSize: '0.86rem', color: 'var(--status-avail)' }}>{passMsg}</div>}
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
