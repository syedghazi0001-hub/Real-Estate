import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Film,
  KeyRound,
  LayoutTemplate,
  LogOut,
  MessageCircle,
  Plus,
  Save,
  Tag,
  Trash2
} from 'lucide-react';
import {
  Branch,
  CategoryTag,
  HeroSlide,
  Inquiry,
  InquiryStatus,
  Property,
  RoomVideo,
  SiteContent,
  StorageProvider,
  StorageSummary
} from '../../types';
import {
  changeRolePassword,
  deleteBranch,
  deleteInquiry,
  deleteProperty,
  fetchInquiries,
  logoutSession,
  saveBranch,
  saveProperty,
  saveSiteContent,
  updateInquiryStatus
} from '../../lib/api';
import { openWhatsappRedirect } from '../../lib/whatsapp';
import { MediaUploadField } from './MediaUploadField';
import { FLOOR_OPTIONS, STORY_OPTIONS } from '../../data/defaultData';
import { geocodePlaceName, parseLatLngFromInput } from '../../lib/locationSearch';

type OwnerTab = 'leads' | 'properties' | 'categories' | 'hero' | 'branches' | 'security';

interface Props {
  mode: 'live' | 'local';
  content: SiteContent;
  branches: Branch[];
  properties: Property[];
  storage: StorageSummary;
  onDataChange: () => Promise<void>;
  onBackHome: () => void;
  onLoggedOut: () => void;
}

export const OwnerPanel: React.FC<Props> = ({
  mode,
  content,
  branches,
  properties,
  storage,
  onDataChange,
  onBackHome,
  onLoggedOut
}) => {
  const [tab, setTab] = useState<OwnerTab>('leads');
  const [draftContent, setDraftContent] = useState<SiteContent>(content);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [editingProp, setEditingProp] = useState<Property | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatTone, setNewCatTone] = useState<CategoryTag['tone']>('amber');
  const [newPass, setNewPass] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setDraftContent(content);
  }, [content]);

  useEffect(() => {
    fetchInquiries(mode).then(setInquiries);
  }, [mode]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const filteredLeads = useMemo(() => {
    return inquiries.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (branchFilter !== 'all' && i.branchId !== branchFilter) return false;
      return true;
    });
  }, [inquiries, statusFilter, branchFilter]);

  const categories = draftContent.categories || [];

  const getCategoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.label || slug;

  const getCategoryTone = (slug: string) =>
    categories.find((c) => c.slug === slug)?.tone || 'neutral';

  const saveContentChanges = async (next: SiteContent, message: string) => {
    setDraftContent(next);
    const res = await saveSiteContent(mode, next);
    if (res.ok) {
      await onDataChange();
      showToast(message);
    } else {
      showToast(res.error || 'Could not save changes.');
    }
  };

  const handleQuickStatus = async (prop: Property, newStatus: string) => {
    const res = await saveProperty(mode, { ...prop, status: newStatus });
    if (res.ok) {
      await onDataChange();
      showToast(`Status updated to ${getCategoryLabel(newStatus)}.`);
    }
  };

  const startNewProperty = () => {
    setEditingProp({
      id: `prop-${Date.now().toString(36)}`,
      slug: '',
      title: '',
      branchId: branches[0]?.id || '',
      purpose: 'sale',
      propertyType: 'Modern House',
      status: categories[0]?.slug || 'available',
      featured: true,
      pricePkr: 'PKR ',
      sizeLabel: '1 Kanal',
      bedrooms: 5,
      bathrooms: 6,
      garages: 2,
      stories: 'Double Storey',
      coveredAreaSqFt: '',
      dimensions: '',
      facing: '',
      roadWidth: '',
      isCorner: false,
      furnishing: 'Unfurnished',
      possession: 'Ready',
      locationLabel: '',
      summary: '',
      coverImage: '/images/hero-1.jpg',
      gallery: [],
      highlights: [],
      youtubeTourUrl: '',
      sortOrder: properties.length + 1,
      rooms: [
        {
          id: `rm-${Date.now().toString(36)}-1`,
          propertyId: '',
          floorLabel: 'Ground Floor',
          roomName: 'Room 01 · Main Lounge',
          subtitle: 'Ground Floor',
          description: '',
          provider: storage.nextUploadProvider,
          videoUrl: '',
          posterUrl: '/images/hero-2.jpg',
          sizeMb: 0,
          durationSec: 30,
          sortOrder: 1
        }
      ]
    });
  };

  const addRoom = () => {
    if (!editingProp) return;
    const idx = editingProp.rooms.length + 1;
    const room: RoomVideo = {
      id: `rm-${Date.now().toString(36)}-${idx}`,
      propertyId: editingProp.id,
      floorLabel: 'Ground Floor',
      roomName: `Room ${String(idx).padStart(2, '0')} · New Room`,
      subtitle: 'Walkthrough Clip',
      description: '',
      provider: storage.nextUploadProvider,
      videoUrl: '',
      posterUrl: '/images/room-kitchen.jpg',
      sizeMb: 0,
      durationSec: 30,
      sortOrder: idx
    };
    setEditingProp({ ...editingProp, rooms: [...editingProp.rooms, room] });
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProp || !editingProp.title.trim()) return;
    const res = await saveProperty(mode, editingProp);
    if (res.ok) {
      setEditingProp(null);
      await onDataChange();
      showToast('Property & media saved.');
    } else {
      showToast(res.error || 'Error saving property.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCatLabel.trim();
    if (!label) return;
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug || categories.some((c) => c.slug === slug)) {
      showToast('Category already exists.');
      return;
    }
    const next: SiteContent = {
      ...draftContent,
      categories: [...categories, { id: `cat-${Date.now().toString(36)}`, slug, label, tone: newCatTone }]
    };
    setNewCatLabel('');
    await saveContentChanges(next, `Added "${label}" category.`);
  };

  const handleDeleteCategory = async (id: string) => {
    const next: SiteContent = {
      ...draftContent,
      categories: categories.filter((c) => c.id !== id)
    };
    await saveContentChanges(next, 'Category removed.');
  };

  const newLeadsCount = inquiries.filter((i) => i.status === 'new').length;
  const availableCount = properties.filter((p) => p.status === 'available').length;
  const soldCount = properties.filter((p) => p.status === 'sold').length;

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#e5a93b', fontWeight: 700 }}>
            Owner Portal
          </div>
          <div className="nav__title" style={{ marginTop: 4 }}>{content.brandName}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--dark-muted)', marginTop: 4 }}>
            {mode === 'live' ? 'Live Cloudflare D1 + R2' : 'Local Preview Mode'}
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
          <button className={`panel-nav-btn ${tab === 'leads' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('leads')}>
            <MessageCircle size={16} /> Inquiries ({newLeadsCount})
          </button>
          <button className={`panel-nav-btn ${tab === 'properties' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('properties')}>
            <Film size={16} /> Properties & Videos
          </button>
          <button className={`panel-nav-btn ${tab === 'categories' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('categories')}>
            <Tag size={16} /> Categories / Tags
          </button>
          <button className={`panel-nav-btn ${tab === 'hero' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('hero')}>
            <LayoutTemplate size={16} /> Hero Video / Slides
          </button>
          <button className={`panel-nav-btn ${tab === 'branches' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('branches')}>
            <Building2 size={16} /> Branches
          </button>
          <button className={`panel-nav-btn ${tab === 'security' ? 'panel-nav-btn--active' : ''}`} onClick={() => setTab('security')}>
            <KeyRound size={16} /> Change Password
          </button>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button className="panel-nav-btn" onClick={onBackHome}><ArrowLeft size={16} /> View Public Site</button>
          <button className="panel-nav-btn" onClick={async () => { await logoutSession(mode); onLoggedOut(); }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="panel-main">
        {toast && <div className="panel-toast">{toast}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">New Inquiries</div>
            <div className="panel-stat">{newLeadsCount}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Total Listings</div>
            <div className="panel-stat">{properties.length}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Available</div>
            <div className="panel-stat">{availableCount}</div>
          </div>
          <div className="panel-card" style={{ margin: 0 }}>
            <div className="field-label">Sold</div>
            <div className="panel-stat">{soldCount}</div>
          </div>
        </div>

        {/* LEADS */}
        {tab === 'leads' && (
          <div className="panel-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <h2 className="display-h3">Incoming WhatsApp Leads & Visits</h2>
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

            {filteredLeads.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No inquiries match the selected filters.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {filteredLeads.map((item) => (
                  <div key={item.id} className="panel-item-row">
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                      <div>
                        <strong>{item.fullName}</strong> · <span style={{ color: 'var(--ink-soft)' }}>{item.phone}</span>
                        {item.propertyTitle && (
                          <div style={{ fontSize: '0.82rem', color: 'var(--accent-dark)', fontWeight: 600 }}>
                            Property: {item.propertyTitle}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <select
                          className="select"
                          style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto' }}
                          value={item.status}
                          onChange={async (e) => {
                            const status = e.target.value as InquiryStatus;
                            setInquiries((prev) => prev.map((x) => (x.id === item.id ? { ...x, status } : x)));
                            await updateInquiryStatus(mode, item.id, status);
                          }}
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
                        <button
                          className="btn btn--outline btn--sm"
                          onClick={async () => {
                            if (!window.confirm('Delete this inquiry?')) return;
                            setInquiries((prev) => prev.filter((x) => x.id !== item.id));
                            await deleteInquiry(mode, item.id);
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: '6px 0', fontSize: '0.9rem', color: 'var(--ink-soft)' }}>{item.message}</p>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {item.inquiryType} {item.preferredDate ? `· Preferred: ${item.preferredDate}` : ''} · {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROPERTIES & REAL FILE UPLOADS */}
        {tab === 'properties' && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div>
                <h2 className="display-h3" style={{ fontSize: '1.7rem' }}>Manage Properties & Room Videos</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  Upload real photos & room-by-room MP4 clips directly, or change status to Sold / Reserved / custom category.
                </p>
              </div>
              <button className="btn btn--primary btn--sm" onClick={startNewProperty}>
                <Plus size={15} /> Add Property
              </button>
            </div>

            {editingProp ? (
              <form className="panel-card" onSubmit={handleSaveProperty} style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 className="display-h3">Edit Property</h3>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditingProp(null)}>Cancel</button>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label className="field-label">Title *</label>
                    <input className="input" required value={editingProp.title} onChange={(e) => setEditingProp({ ...editingProp, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Price (PKR)</label>
                    <input className="input" value={editingProp.pricePkr} onChange={(e) => setEditingProp({ ...editingProp, pricePkr: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Branch</label>
                    <select className="select" value={editingProp.branchId} onChange={(e) => setEditingProp({ ...editingProp, branchId: e.target.value })}>
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Category / Status</label>
                    <select className="select" value={editingProp.status} onChange={(e) => setEditingProp({ ...editingProp, status: e.target.value })}>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Purpose</label>
                    <select className="select" value={editingProp.purpose} onChange={(e) => setEditingProp({ ...editingProp, purpose: e.target.value as Property['purpose'] })}>
                      <option value="sale">For Sale</option>
                      <option value="rent">For Rent</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Size (e.g. 1 Kanal)</label>
                    <input className="input" value={editingProp.sizeLabel} onChange={(e) => setEditingProp({ ...editingProp, sizeLabel: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Location</label>
                    <input className="input" value={editingProp.locationLabel} onChange={(e) => setEditingProp({ ...editingProp, locationLabel: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Property Type</label>
                    <input className="input" value={editingProp.propertyType} onChange={(e) => setEditingProp({ ...editingProp, propertyType: e.target.value })} />
                  </div>
                </div>


                <div className="panel-item-row" style={{ display: 'grid', gap: 8 }}>
                  <label className="field-label" style={{ margin: 0 }}>Exact Map Pin (for Automatic Nearby Search)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      className="input"
                      style={{ flex: 1, minWidth: 220 }}
                      placeholder="Paste Google Maps link OR lat, lng (e.g. 31.4316, 73.1282)"
                      defaultValue={editingProp.lat && editingProp.lng ? `${editingProp.lat}, ${editingProp.lng}` : ''}
                      onBlur={(e) => {
                        const parsed = parseLatLngFromInput(e.target.value);
                        if (parsed) {
                          setEditingProp({ ...editingProp, lat: parsed.lat, lng: parsed.lng });
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={async () => {
                        const coords = await geocodePlaceName(editingProp.locationLabel || editingProp.title, content.officeCity);
                        if (coords) {
                          setEditingProp({ ...editingProp, lat: coords.lat, lng: coords.lng });
                          showToast(`Pin found: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
                        } else {
                          showToast('Could not auto-find pin. Paste a Google Maps link instead.');
                        }
                      }}
                    >
                      Auto-Find Pin
                    </button>
                  </div>
                  {editingProp.lat && editingProp.lng && (
                    <div style={{ fontSize: '0.78rem', color: '#155c3c', fontWeight: 600 }}>
                      Saved pin: {editingProp.lat.toFixed(5)}, {editingProp.lng.toFixed(5)} — nearby searches will match this automatically.
                    </div>
                  )}
                </div>

                <MediaUploadField
                  mode={mode}
                  label="Cover Photo"
                  value={editingProp.coverImage}
                  folder="images"
                  accept="image/*"
                  onUploaded={(url) => setEditingProp({ ...editingProp, coverImage: url })}
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr) auto', gap: 12, alignItems: 'end' }}>
                  <div>
                    <label className="field-label">Beds</label>
                    <input type="number" className="input" value={editingProp.bedrooms} onChange={(e) => setEditingProp({ ...editingProp, bedrooms: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="field-label">Baths</label>
                    <input type="number" className="input" value={editingProp.bathrooms} onChange={(e) => setEditingProp({ ...editingProp, bathrooms: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="field-label">Cars</label>
                    <input type="number" className="input" value={editingProp.garages} onChange={(e) => setEditingProp({ ...editingProp, garages: Number(e.target.value) })} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 12, fontSize: '0.86rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={editingProp.featured} onChange={(e) => setEditingProp({ ...editingProp, featured: e.target.checked })} />
                    Featured
                  </label>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label className="field-label">Stories / Floors</label>
                    <select className="select" value={editingProp.stories || ''} onChange={(e) => setEditingProp({ ...editingProp, stories: e.target.value })}>
                      <option value="">Select storeys...</option>
                      {STORY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Dimensions (e.g. 50 × 90 ft)</label>
                    <input className="input" placeholder="50 × 90 ft" value={editingProp.dimensions || ''} onChange={(e) => setEditingProp({ ...editingProp, dimensions: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Covered Area (e.g. 4,800 sq ft)</label>
                    <input className="input" placeholder="4,800 sq ft" value={editingProp.coveredAreaSqFt || ''} onChange={(e) => setEditingProp({ ...editingProp, coveredAreaSqFt: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Facing (e.g. East Open / Park Facing)</label>
                    <input className="input" placeholder="East Open" value={editingProp.facing || ''} onChange={(e) => setEditingProp({ ...editingProp, facing: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Road Width (e.g. 60 ft Road)</label>
                    <input className="input" placeholder="40 ft Road" value={editingProp.roadWidth || ''} onChange={(e) => setEditingProp({ ...editingProp, roadWidth: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Furnishing</label>
                    <select className="select" value={editingProp.furnishing || ''} onChange={(e) => setEditingProp({ ...editingProp, furnishing: e.target.value })}>
                      <option value="">None / Plot</option>
                      <option value="Unfurnished">Unfurnished</option>
                      <option value="Semi-Furnished">Semi-Furnished</option>
                      <option value="Fully Furnished">Fully Furnished</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Possession Status</label>
                    <select className="select" value={editingProp.possession || ''} onChange={(e) => setEditingProp({ ...editingProp, possession: e.target.value })}>
                      <option value="Ready">Ready / Possession Available</option>
                      <option value="Under Construction">Under Construction</option>
                      <option value="Balloted">Balloted</option>
                    </select>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 22, fontSize: '0.86rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={Boolean(editingProp.isCorner)} onChange={(e) => setEditingProp({ ...editingProp, isCorner: e.target.checked })} />
                    Corner Plot / House (Two-Side Open)
                  </label>
                </div>

                <div>
                  <label className="field-label">Summary</label>
                  <textarea className="textarea" value={editingProp.summary} onChange={(e) => setEditingProp({ ...editingProp, summary: e.target.value })} />
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h4 className="display-h3" style={{ fontSize: '1.2rem' }}>Room-by-Room Videos ({editingProp.rooms.length})</h4>
                    <button type="button" className="btn btn--outline btn--sm" onClick={addRoom}>
                      <Plus size={14} /> Add Room
                    </button>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    {editingProp.rooms.map((rm, idx) => (
                      <div key={rm.id} className="panel-item-row" style={{ display: 'grid', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>Room #{idx + 1}</strong>
                          <button
                            type="button"
                            onClick={() => setEditingProp({ ...editingProp, rooms: editingProp.rooms.filter((x) => x.id !== rm.id) })}
                            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#9c2720' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                          <select className="select" value={rm.floorLabel || 'Ground Floor'} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, floorLabel: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }}>
                            {FLOOR_OPTIONS.map((fl) => <option key={fl} value={fl}>{fl}</option>)}
                          </select>
                          <input className="input" placeholder="Room name" value={rm.roomName} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, roomName: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <select className="select" value={rm.provider} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, provider: e.target.value as StorageProvider }; setEditingProp({ ...editingProp, rooms });
                          }}>
                            <option value="r2">Cloudflare R2 (10 GB Free)</option>
                            <option value="b2">Backblaze B2 (10 GB Free)</option>
                            <option value="youtube">YouTube Unlisted</option>
                          </select>
                        </div>

                        <MediaUploadField
                          mode={mode}
                          label="Room Video (.mp4)"
                          value={rm.videoUrl}
                          folder="videos"
                          accept="video/*"
                          onUploaded={(url, sizeMb) => {
                            const rooms = [...editingProp.rooms];
                            rooms[idx] = { ...rm, videoUrl: url, sizeMb: sizeMb ?? rm.sizeMb };
                            setEditingProp({ ...editingProp, rooms });
                          }}
                        />

                        <MediaUploadField
                          mode={mode}
                          label="Room Poster Photo"
                          value={rm.posterUrl}
                          folder="images"
                          accept="image/*"
                          onUploaded={(url) => {
                            const rooms = [...editingProp.rooms];
                            rooms[idx] = { ...rm, posterUrl: url };
                            setEditingProp({ ...editingProp, rooms });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn--primary" style={{ width: 'fit-content' }}>
                  <Save size={15} /> Save Property
                </button>
              </form>
            ) : (
              <div className="panel-card" style={{ display: 'grid', gap: 10 }}>
                {properties.map((p) => (
                  <div key={p.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={p.coverImage} alt={p.title} style={{ width: 72, height: 50, objectFit: 'cover', borderRadius: 8 }} />
                      <div>
                        <strong>{p.title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                          {p.pricePkr} · {p.sizeLabel} · {p.rooms.length} room clips
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className={`badge badge--tone-${getCategoryTone(p.status)}`}>{getCategoryLabel(p.status)}</span>
                      <select
                        className="select"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', width: 'auto' }}
                        value={p.status}
                        onChange={(e) => handleQuickStatus(p, e.target.value)}
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.slug}>{cat.label}</option>
                        ))}
                      </select>
                      <button className="btn btn--outline btn--sm" onClick={() => setEditingProp(p)}>Edit</button>
                      <button
                        className="btn btn--danger btn--sm"
                        onClick={async () => {
                          if (!window.confirm('Delete this property?')) return;
                          await deleteProperty(mode, p.id);
                          await onDataChange();
                          showToast('Property deleted.');
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CUSTOM CATEGORIES */}
        {tab === 'categories' && (
          <div className="panel-card">
            <h2 className="display-h3" style={{ marginBottom: 8 }}>Custom Property Categories</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: '0 0 18px' }}>
              Create tags like <strong>Sold Out</strong>, <strong>Pre-Launch</strong>, or <strong>Hot Deal</strong>. They instantly appear as filter pills on the website and in the property status dropdown.
            </p>

            <form onSubmit={handleAddCategory} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
              <input
                className="input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder="New category name (e.g. Pre-Launch)"
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
              />
              <select className="select" style={{ width: 140 }} value={newCatTone} onChange={(e) => setNewCatTone(e.target.value as CategoryTag['tone'])}>
                <option value="green">Green</option>
                <option value="amber">Amber</option>
                <option value="red">Red</option>
                <option value="neutral">Neutral</option>
              </select>
              <button className="btn btn--primary btn--sm" type="submit">
                <Plus size={14} /> Add Category
              </button>
            </form>

            <div style={{ display: 'grid', gap: 10 }}>
              {categories.map((cat) => (
                <div key={cat.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge badge--tone-${cat.tone}`}>{cat.label}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>{cat.slug}</span>
                  </div>
                  <button className="btn btn--outline btn--sm" onClick={() => handleDeleteCategory(cat.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HERO VIDEO OR SLIDESHOW */}
        {tab === 'hero' && (
          <div className="panel-card" style={{ display: 'grid', gap: 18 }}>
            <div>
              <h2 className="display-h3" style={{ marginBottom: 6 }}>Hero Background (Single Video or Slideshow)</h2>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: 0 }}>
                Choose whether the Hero plays one looping video or cycles through photo/video slides.
              </p>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Hero Mode</label>
                <select
                  className="select"
                  value={draftContent.heroMode}
                  onChange={(e) => setDraftContent({ ...draftContent, heroMode: e.target.value as 'slideshow' | 'video' })}
                >
                  <option value="slideshow">Slideshow (Multiple Photos / Clips)</option>
                  <option value="video">Single Looping Hero Video</option>
                </select>
              </div>
              <div>
                <label className="field-label">Hero Headline (use Enter for 2 lines)</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 54 }}
                  value={draftContent.heroHeadline}
                  onChange={(e) => setDraftContent({ ...draftContent, heroHeadline: e.target.value })}
                />
              </div>
            </div>

            {draftContent.heroMode === 'video' ? (
              <MediaUploadField
                mode={mode}
                label="Upload Single Hero Video (.mp4)"
                value={draftContent.heroSingleVideoUrl}
                folder="hero"
                accept="video/*"
                onUploaded={(url) => setDraftContent({ ...draftContent, heroSingleVideoUrl: url })}
              />
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Slides ({draftContent.heroSlides.length})</strong>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => {
                      const s: HeroSlide = {
                        id: `slide-${Date.now().toString(36)}`,
                        eyebrow: 'Featured',
                        headline: 'New Slide',
                        subline: '',
                        imageUrl: '/images/hero-1.jpg',
                        videoUrl: '',
                        ctaLabel: 'Explore'
                      };
                      setDraftContent({ ...draftContent, heroSlides: [...draftContent.heroSlides, s] });
                    }}
                  >
                    <Plus size={14} /> Add Slide
                  </button>
                </div>

                {draftContent.heroSlides.map((slide, idx) => (
                  <div key={slide.id} className="panel-item-row" style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>Slide {idx + 1}</strong>
                      <button
                        type="button"
                        onClick={() => setDraftContent({ ...draftContent, heroSlides: draftContent.heroSlides.filter((s) => s.id !== slide.id) })}
                        style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#9c2720' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <MediaUploadField
                      mode={mode}
                      label="Slide Image"
                      value={slide.imageUrl}
                      folder="hero"
                      accept="image/*"
                      onUploaded={(url) => {
                        const heroSlides = [...draftContent.heroSlides];
                        heroSlides[idx] = { ...slide, imageUrl: url };
                        setDraftContent({ ...draftContent, heroSlides });
                      }}
                    />
                    <MediaUploadField
                      mode={mode}
                      label="Optional Slide Video (.mp4)"
                      value={slide.videoUrl || ''}
                      folder="hero"
                      accept="video/*"
                      onUploaded={(url) => {
                        const heroSlides = [...draftContent.heroSlides];
                        heroSlides[idx] = { ...slide, videoUrl: url };
                        setDraftContent({ ...draftContent, heroSlides });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <button className="btn btn--primary" style={{ width: 'fit-content' }} onClick={() => saveContentChanges(draftContent, 'Hero settings saved.')}>
              <Save size={15} /> Save Hero Settings
            </button>
          </div>
        )}

        {/* BRANCHES */}
        {tab === 'branches' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="display-h3" style={{ fontSize: '1.7rem' }}>Branches</h2>
              <button
                className="btn btn--primary btn--sm"
                onClick={() =>
                  setEditingBranch({
                    id: `br-${Date.now().toString(36)}`,
                    name: '',
                    area: '',
                    address: '',
                    phone: '',
                    whatsapp: '',
                    hours: 'Mon – Sun · 10:00 AM – 8:00 PM',
                    managerName: '',
                    isActive: true,
                    sortOrder: branches.length + 1
                  })
                }
              >
                <Plus size={14} /> Add Branch
              </button>
            </div>

            {editingBranch ? (
              <form
                className="panel-card"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editingBranch.name.trim()) return;
                  const res = await saveBranch(mode, editingBranch);
                  if (res.ok) {
                    setEditingBranch(null);
                    await onDataChange();
                    showToast('Branch saved.');
                  }
                }}
                style={{ display: 'grid', gap: 12 }}
              >
                <div className="form-grid-2">
                  <div><label className="field-label">Branch Name</label><input className="input" required value={editingBranch.name} onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })} /></div>
                  <div><label className="field-label">Area</label><input className="input" value={editingBranch.area} onChange={(e) => setEditingBranch({ ...editingBranch, area: e.target.value })} /></div>
                  <div><label className="field-label">Manager</label><input className="input" value={editingBranch.managerName} onChange={(e) => setEditingBranch({ ...editingBranch, managerName: e.target.value })} /></div>
                  <div><label className="field-label">WhatsApp (923...)</label><input className="input" value={editingBranch.whatsapp} onChange={(e) => setEditingBranch({ ...editingBranch, whatsapp: e.target.value })} /></div>
                  <div><label className="field-label">Phone</label><input className="input" value={editingBranch.phone} onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })} /></div>
                  <div><label className="field-label">Hours</label><input className="input" value={editingBranch.hours} onChange={(e) => setEditingBranch({ ...editingBranch, hours: e.target.value })} /></div>
                </div>
                <div><label className="field-label">Address</label><input className="input" value={editingBranch.address} onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn--primary btn--sm"><Save size={14} /> Save Branch</button>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditingBranch(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="panel-card" style={{ display: 'grid', gap: 10 }}>
                {branches.map((b) => (
                  <div key={b.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <strong>{b.name}</strong> ({b.area})
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{b.address} · WA: {b.whatsapp}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn--outline btn--sm" onClick={() => setEditingBranch(b)}>Edit</button>
                      <button className="btn btn--danger btn--sm" onClick={async () => {
                        if (!window.confirm('Delete this branch?')) return;
                        await deleteBranch(mode, b.id);
                        await onDataChange();
                        showToast('Branch removed.');
                      }}><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PASSWORD */}
        {tab === 'security' && (
          <div className="panel-card" style={{ maxWidth: 460 }}>
            <h2 className="display-h3" style={{ marginBottom: 12 }}>Change Owner Password</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await changeRolePassword(mode, 'owner', newPass);
                showToast(res.ok ? 'Owner password updated.' : res.error || 'Error updating password.');
                if (res.ok) setNewPass('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div>
                <label className="field-label">New Password (min 8 characters)</label>
                <input type="password" className="input" required minLength={8} value={newPass} onChange={(e) => setNewPass(e.target.value)} />
              </div>
              <button className="btn btn--primary" type="submit">Update Password</button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
