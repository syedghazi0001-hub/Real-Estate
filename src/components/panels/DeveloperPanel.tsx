import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Database,
  Film,
  HardDrive,
  KeyRound,
  LayoutTemplate,
  LogOut,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Type
} from 'lucide-react';
import {
  Branch,
  HeroSlide,
  Property,
  RoomVideo,
  SiteContent,
  StorageProvider,
  StorageSummary
} from '../../types';
import {
  changeRolePassword,
  deleteBranch,
  deleteProperty,
  logoutSession,
  saveBranch,
  saveProperty,
  saveSiteContent
} from '../../lib/api';

type DevSection =
  | 'brand'
  | 'hero'
  | 'stats'
  | 'copy'
  | 'properties'
  | 'branches'
  | 'storage'
  | 'security';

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

export const DeveloperPanel: React.FC<Props> = ({
  mode,
  content,
  branches,
  properties,
  storage,
  onDataChange,
  onBackHome,
  onLoggedOut
}) => {
  const [section, setSection] = useState<DevSection>('properties');
  const [draftContent, setDraftContent] = useState<SiteContent>(content);
  const [toast, setToast] = useState('');

  // Property filters & editor
  const [propBranchFilter, setPropBranchFilter] = useState('all');
  const [propStatusFilter, setPropStatusFilter] = useState('all');
  const [editingProp, setEditingProp] = useState<Property | null>(null);

  // Branch editor
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  // Password manager
  const [devPass, setDevPass] = useState('');
  const [ownerPass, setOwnerPass] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const filteredProps = useMemo(() => {
    return properties.filter((p) => {
      if (propBranchFilter !== 'all' && p.branchId !== propBranchFilter) return false;
      if (propStatusFilter !== 'all' && p.status !== propStatusFilter) return false;
      return true;
    });
  }, [properties, propBranchFilter, propStatusFilter]);

  const persistContent = async () => {
    const res = await saveSiteContent(mode, draftContent);
    if (res.ok) {
      await onDataChange();
      showToast('Site content saved.');
    } else {
      showToast(res.error || 'Failed to save.');
    }
  };

  const startNewProperty = () => {
    const nextProv: StorageProvider = storage.nextUploadProvider;
    setEditingProp({
      id: `prop-${Date.now().toString(36)}`,
      slug: '',
      title: '',
      branchId: branches[0]?.id || '',
      purpose: 'sale',
      propertyType: 'Modern House',
      status: 'available',
      featured: true,
      pricePkr: 'PKR ',
      sizeLabel: '1 Kanal',
      bedrooms: 5,
      bathrooms: 6,
      garages: 2,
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
          roomName: 'Room 01 · Main Lounge',
          subtitle: 'Ground Floor',
          description: '',
          provider: nextProv,
          videoUrl: '',
          posterUrl: '/images/hero-2.jpg',
          sizeMb: 18,
          durationSec: 35,
          sortOrder: 1
        }
      ]
    });
  };

  const addRoomToDraft = () => {
    if (!editingProp) return;
    const idx = editingProp.rooms.length + 1;
    const room: RoomVideo = {
      id: `rm-${Date.now().toString(36)}-${idx}`,
      propertyId: editingProp.id,
      roomName: `Room ${String(idx).padStart(2, '0')} · New Section`,
      subtitle: 'Walkthrough Clip',
      description: '',
      provider: storage.nextUploadProvider,
      videoUrl: '',
      posterUrl: '/images/room-kitchen.jpg',
      sizeMb: 16,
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
      showToast('Property & room videos saved.');
    } else {
      showToast(res.error || 'Error saving property.');
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (!window.confirm('Delete this property and all attached room video records?')) return;
    await deleteProperty(mode, id);
    await onDataChange();
    showToast('Property deleted — storage quota freed.');
  };

  const startNewBranch = () => {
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
    });
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !editingBranch.name.trim()) return;
    const res = await saveBranch(mode, editingBranch);
    if (res.ok) {
      setEditingBranch(null);
      await onDataChange();
      showToast('Branch saved.');
    }
  };

  const handleDeleteBranch = async (id: string) => {
    if (!window.confirm('Delete this branch?')) return;
    await deleteBranch(mode, id);
    await onDataChange();
    showToast('Branch removed.');
  };

  const r2Pct = Math.min(100, (storage.r2UsedMb / storage.r2LimitMb) * 100);
  const b2Pct = Math.min(100, (storage.b2UsedMb / storage.b2LimitMb) * 100);

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d6ba84', fontWeight: 700 }}>
            Developer CMS
          </div>
          <div className="nav__title" style={{ marginTop: 4 }}>{draftContent.brandName}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--dark-muted)', marginTop: 4 }}>
            Mode: {mode === 'live' ? 'Live Cloudflare D1' : 'Local Preview Storage'}
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          <button className={`panel-nav-btn ${section === 'properties' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('properties')}>
            <Film size={16} /> Properties & Room Videos
          </button>
          <button className={`panel-nav-btn ${section === 'branches' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('branches')}>
            <Building2 size={16} /> Branches
          </button>
          <button className={`panel-nav-btn ${section === 'hero' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('hero')}>
            <LayoutTemplate size={16} /> Hero Slideshow
          </button>
          <button className={`panel-nav-btn ${section === 'stats' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('stats')}>
            <SlidersHorizontal size={16} /> Stats Strip
          </button>
          <button className={`panel-nav-btn ${section === 'brand' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('brand')}>
            <Database size={16} /> Brand & WhatsApp
          </button>
          <button className={`panel-nav-btn ${section === 'copy' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('copy')}>
            <Type size={16} /> Section Copy (All Text)
          </button>
          <button className={`panel-nav-btn ${section === 'storage' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('storage')}>
            <HardDrive size={16} /> 20 GB Storage Router
          </button>
          <button className={`panel-nav-btn ${section === 'security' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('security')}>
            <KeyRound size={16} /> Security & Passwords
          </button>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button className="panel-nav-btn" onClick={onBackHome}><ArrowLeft size={16} /> Public Website</button>
          <button className="panel-nav-btn" onClick={async () => { await logoutSession(mode); onLoggedOut(); }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="panel-main">
        {toast && (
          <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 120, background: 'var(--dark-band)', color: '#fff', padding: '12px 18px', borderRadius: 4, fontSize: '0.86rem', border: '1px solid var(--accent)' }}>
            {toast}
          </div>
        )}

        {/* PROPERTIES & ROOM VIDEOS */}
        {section === 'properties' && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div>
                <h1 className="display-h3" style={{ fontSize: '1.9rem' }}>Properties & Room-by-Room Videos</h1>
                <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                  Next auto-routed upload pool: <strong>{storage.nextUploadProvider.toUpperCase()}</strong> ({storage.totalUsedMb} MB / {storage.totalLimitMb} MB used)
                </p>
              </div>
              <button className="btn btn--primary btn--sm" onClick={startNewProperty}>
                <Plus size={15} /> Add Property
              </button>
            </div>

            {editingProp ? (
              <form className="panel-card" onSubmit={handleSaveProperty} style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="display-h3">Edit Property</h2>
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
                    <label className="field-label">Status</label>
                    <select className="select" value={editingProp.status} onChange={(e) => setEditingProp({ ...editingProp, status: e.target.value as Property['status'] })}>
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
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
                    <label className="field-label">Size (e.g. 1 Kanal, 10 Marla)</label>
                    <input className="input" value={editingProp.sizeLabel} onChange={(e) => setEditingProp({ ...editingProp, sizeLabel: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Location Label</label>
                    <input className="input" value={editingProp.locationLabel} onChange={(e) => setEditingProp({ ...editingProp, locationLabel: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Cover Image URL (Cloudinary / Local)</label>
                    <input className="input" value={editingProp.coverImage} onChange={(e) => setEditingProp({ ...editingProp, coverImage: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Property Type</label>
                    <input className="input" value={editingProp.propertyType} onChange={(e) => setEditingProp({ ...editingProp, propertyType: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Optional Full 4K YouTube Unlisted URL</label>
                    <input className="input" value={editingProp.youtubeTourUrl} onChange={(e) => setEditingProp({ ...editingProp, youtubeTourUrl: e.target.value })} placeholder="https://youtube.com/watch?v=..." />
                  </div>
                </div>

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
                    Featured in Sticky Showcase
                  </label>
                </div>

                <div>
                  <label className="field-label">Summary</label>
                  <textarea className="textarea" value={editingProp.summary} onChange={(e) => setEditingProp({ ...editingProp, summary: e.target.value })} />
                </div>

                <div>
                  <label className="field-label">Highlights (comma separated)</label>
                  <input
                    className="input"
                    value={editingProp.highlights.join(', ')}
                    onChange={(e) => setEditingProp({ ...editingProp, highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>

                {/* ROOM-BY-ROOM VIDEO BUILDER */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 className="display-h3" style={{ fontSize: '1.35rem' }}>Room-by-Room Video Sections ({editingProp.rooms.length})</h3>
                    <button type="button" className="btn btn--outline btn--sm" onClick={addRoomToDraft}>
                      <Plus size={14} /> Add Room Section
                    </button>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    {editingProp.rooms.map((rm, idx) => (
                      <div key={rm.id} style={{ border: '1px solid var(--border-strong)', padding: 14, borderRadius: 4, background: '#fff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                          <strong style={{ fontSize: '0.86rem' }}>Section #{idx + 1}</strong>
                          <button
                            type="button"
                            onClick={() => setEditingProp({ ...editingProp, rooms: editingProp.rooms.filter((x) => x.id !== rm.id) })}
                            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#8a2c24' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="form-grid-2">
                          <input className="input" placeholder="Room name (e.g. Room 01 · Lounge)" value={rm.roomName} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, roomName: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <select className="select" value={rm.provider} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, provider: e.target.value as StorageProvider }; setEditingProp({ ...editingProp, rooms });
                          }}>
                            <option value="r2">Pool 1: Cloudflare R2 (10 GB Free)</option>
                            <option value="b2">Pool 2: Backblaze B2 via CF (10 GB Free)</option>
                            <option value="youtube">Overflow: YouTube Unlisted</option>
                          </select>
                          <input className="input" placeholder="Video URL (.mp4 or YouTube link)" value={rm.videoUrl} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, videoUrl: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <input className="input" placeholder="Poster image URL (Cloudinary)" value={rm.posterUrl} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, posterUrl: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <input type="number" className="input" placeholder="Size (MB)" value={rm.sizeMb} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, sizeMb: Number(e.target.value) }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <input className="input" placeholder="Short subtitle" value={rm.subtitle} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, subtitle: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                        </div>
                        <input className="input" style={{ marginTop: 10 }} placeholder="Short room description" value={rm.description} onChange={(e) => {
                          const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, description: e.target.value }; setEditingProp({ ...editingProp, rooms });
                        }} />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <button type="submit" className="btn btn--primary"><Save size={15} /> Save Property</button>
                </div>
              </form>
            ) : (
              <div className="panel-card">
                <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                  <select className="select" style={{ width: 200 }} value={propBranchFilter} onChange={(e) => setPropBranchFilter(e.target.value)}>
                    <option value="all">Filter: All Branches</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <select className="select" style={{ width: 180 }} value={propStatusFilter} onChange={(e) => setPropStatusFilter(e.target.value)}>
                    <option value="all">Filter: All Statuses</option>
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  {filteredProps.map((p) => (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, padding: 12, border: '1px solid var(--border)', borderRadius: 4, background: '#fff' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={p.coverImage} alt={p.title} style={{ width: 68, height: 48, objectFit: 'cover', borderRadius: 3 }} />
                        <div>
                          <strong>{p.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                            {p.pricePkr} · {p.sizeLabel} · {p.rooms.length} room clips
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className={`badge badge--${p.status}`}>{p.status}</span>
                        <button className="btn btn--outline btn--sm" onClick={() => setEditingProp(p)}>Edit</button>
                        <button className="btn btn--danger btn--sm" onClick={() => handleDeleteProperty(p.id)} aria-label="Delete property"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BRANCHES */}
        {section === 'branches' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h1 className="display-h3" style={{ fontSize: '1.9rem' }}>Branches Management</h1>
              <button className="btn btn--primary btn--sm" onClick={startNewBranch}><Plus size={15} /> Add Branch</button>
            </div>

            {editingBranch ? (
              <form className="panel-card" onSubmit={handleSaveBranch} style={{ display: 'grid', gap: 14 }}>
                <div className="form-grid-2">
                  <div>
                    <label className="field-label">Branch Name</label>
                    <input className="input" required value={editingBranch.name} onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Area / Society</label>
                    <input className="input" value={editingBranch.area} onChange={(e) => setEditingBranch({ ...editingBranch, area: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Manager Name</label>
                    <input className="input" value={editingBranch.managerName} onChange={(e) => setEditingBranch({ ...editingBranch, managerName: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">WhatsApp Number (923...)</label>
                    <input className="input" value={editingBranch.whatsapp} onChange={(e) => setEditingBranch({ ...editingBranch, whatsapp: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Display Phone</label>
                    <input className="input" value={editingBranch.phone} onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Opening Hours</label>
                    <input className="input" value={editingBranch.hours} onChange={(e) => setEditingBranch({ ...editingBranch, hours: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="field-label">Address</label>
                  <input className="input" value={editingBranch.address} onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })} />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn--primary btn--sm"><Save size={14} /> Save Branch</button>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditingBranch(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="panel-card" style={{ display: 'grid', gap: 12 }}>
                {branches.map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, border: '1px solid var(--border)', borderRadius: 4, background: '#fff' }}>
                    <div>
                      <strong>{b.name}</strong> ({b.area})
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{b.address} · WA: {b.whatsapp}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn--outline btn--sm" onClick={() => setEditingBranch(b)}>Edit</button>
                      <button className="btn btn--danger btn--sm" onClick={() => handleDeleteBranch(b.id)}><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* HERO SLIDESHOW */}
        {section === 'hero' && (
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h1 className="display-h3" style={{ fontSize: '1.9rem' }}>Hero Slideshow</h1>
              <button
                className="btn btn--outline btn--sm"
                onClick={() => {
                  const s: HeroSlide = {
                    id: `slide-${Date.now().toString(36)}`,
                    eyebrow: 'New Collection',
                    headline: 'New hero headline',
                    subline: 'Supporting line here.',
                    imageUrl: '/images/hero-1.jpg',
                    videoUrl: '',
                    ctaLabel: 'Explore Properties'
                  };
                  setDraftContent({ ...draftContent, heroSlides: [...draftContent.heroSlides, s] });
                }}
              >
                <Plus size={14} /> Add Slide
              </button>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {draftContent.heroSlides.map((slide, idx) => (
                <div key={slide.id} style={{ border: '1px solid var(--border-strong)', borderRadius: 4, padding: 16, background: '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <strong>Slide {idx + 1}</strong>
                    <button
                      onClick={() => setDraftContent({ ...draftContent, heroSlides: draftContent.heroSlides.filter((s) => s.id !== slide.id) })}
                      style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#8a2c24' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="form-grid-2">
                    <input className="input" placeholder="Eyebrow" value={slide.eyebrow} onChange={(e) => {
                      const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, eyebrow: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                    }} />
                    <input className="input" placeholder="Button Label" value={slide.ctaLabel} onChange={(e) => {
                      const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, ctaLabel: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                    }} />
                    <input className="input" placeholder="Headline" value={slide.headline} onChange={(e) => {
                      const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, headline: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                    }} />
                    <input className="input" placeholder="Image URL" value={slide.imageUrl} onChange={(e) => {
                      const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, imageUrl: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                    }} />
                  </div>
                  <input className="input" style={{ marginTop: 10 }} placeholder="Optional Background MP4 Video URL (overrides static image)" value={slide.videoUrl || ''} onChange={(e) => {
                    const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, videoUrl: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                  }} />
                  <textarea className="textarea" style={{ marginTop: 10, minHeight: 68 }} placeholder="Subline" value={slide.subline} onChange={(e) => {
                    const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, subline: e.target.value }; setDraftContent({ ...draftContent, heroSlides });
                  }} />
                </div>
              ))}
            </div>

            <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={persistContent}>
              <Save size={15} /> Save Hero Slides
            </button>
          </div>
        )}

        {/* STATS STRIP */}
        {section === 'stats' && (
          <div className="panel-card">
            <h1 className="display-h3" style={{ fontSize: '1.9rem', marginBottom: 16 }}>Stats Strip (Below Hero)</h1>
            <div style={{ display: 'grid', gap: 12 }}>
              {draftContent.stats.map((st, idx) => (
                <div key={st.id} className="form-grid-2">
                  <input className="input" value={st.value} placeholder="Value (e.g. 148)" onChange={(e) => {
                    const stats = [...draftContent.stats]; stats[idx] = { ...st, value: e.target.value }; setDraftContent({ ...draftContent, stats });
                  }} />
                  <input className="input" value={st.label} placeholder="Label (e.g. Active Listings)" onChange={(e) => {
                    const stats = [...draftContent.stats]; stats[idx] = { ...st, label: e.target.value }; setDraftContent({ ...draftContent, stats });
                  }} />
                </div>
              ))}
            </div>
            <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={persistContent}>
              <Save size={15} /> Save Stats
            </button>
          </div>
        )}

        {/* BRAND & WHATSAPP */}
        {section === 'brand' && (
          <div className="panel-card">
            <h1 className="display-h3" style={{ fontSize: '1.9rem', marginBottom: 16 }}>Brand Identity & Global WhatsApp</h1>
            <div className="form-grid-2">
              <div><label className="field-label">Brand Name</label><input className="input" value={draftContent.brandName} onChange={(e) => setDraftContent({ ...draftContent, brandName: e.target.value })} /></div>
              <div><label className="field-label">Monogram (2–3 letters)</label><input className="input" value={draftContent.brandMonogram} onChange={(e) => setDraftContent({ ...draftContent, brandMonogram: e.target.value })} /></div>
              <div><label className="field-label">Tagline</label><input className="input" value={draftContent.brandTagline} onChange={(e) => setDraftContent({ ...draftContent, brandTagline: e.target.value })} /></div>
              <div><label className="field-label">City</label><input className="input" value={draftContent.officeCity} onChange={(e) => setDraftContent({ ...draftContent, officeCity: e.target.value })} /></div>
              <div><label className="field-label">Primary WhatsApp (923...)</label><input className="input" value={draftContent.primaryWhatsapp} onChange={(e) => setDraftContent({ ...draftContent, primaryWhatsapp: e.target.value })} /></div>
              <div><label className="field-label">Display Phone</label><input className="input" value={draftContent.primaryPhone} onChange={(e) => setDraftContent({ ...draftContent, primaryPhone: e.target.value })} /></div>
              <div><label className="field-label">Email</label><input className="input" value={draftContent.primaryEmail} onChange={(e) => setDraftContent({ ...draftContent, primaryEmail: e.target.value })} /></div>
              <div><label className="field-label">Footer Copyright</label><input className="input" value={draftContent.footerCopyright} onChange={(e) => setDraftContent({ ...draftContent, footerCopyright: e.target.value })} /></div>
            </div>
            <div style={{ marginTop: 14 }}>
              <label className="field-label">Footer Blurb</label>
              <textarea className="textarea" value={draftContent.footerBlurb} onChange={(e) => setDraftContent({ ...draftContent, footerBlurb: e.target.value })} />
            </div>
            <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={persistContent}>
              <Save size={15} /> Save Brand Settings
            </button>
          </div>
        )}

        {/* ALL SECTION COPY */}
        {section === 'copy' && (
          <div className="panel-card" style={{ display: 'grid', gap: 16 }}>
            <h1 className="display-h3" style={{ fontSize: '1.9rem' }}>Section-by-Section Copy Editor</h1>
            <div className="form-grid-2">
              <div><label className="field-label">Showcase Eyebrow</label><input className="input" value={draftContent.showcaseEyebrow} onChange={(e) => setDraftContent({ ...draftContent, showcaseEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Showcase Title</label><input className="input" value={draftContent.showcaseTitle} onChange={(e) => setDraftContent({ ...draftContent, showcaseTitle: e.target.value })} /></div>
              <div><label className="field-label">Catalog Eyebrow</label><input className="input" value={draftContent.catalogEyebrow} onChange={(e) => setDraftContent({ ...draftContent, catalogEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Catalog Title</label><input className="input" value={draftContent.catalogTitle} onChange={(e) => setDraftContent({ ...draftContent, catalogTitle: e.target.value })} /></div>
              <div><label className="field-label">Branches Eyebrow</label><input className="input" value={draftContent.branchesEyebrow} onChange={(e) => setDraftContent({ ...draftContent, branchesEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Branches Title</label><input className="input" value={draftContent.branchesTitle} onChange={(e) => setDraftContent({ ...draftContent, branchesTitle: e.target.value })} /></div>
              <div><label className="field-label">CTA Band Title</label><input className="input" value={draftContent.ctaBandTitle} onChange={(e) => setDraftContent({ ...draftContent, ctaBandTitle: e.target.value })} /></div>
              <div><label className="field-label">CTA Band Button</label><input className="input" value={draftContent.ctaBandButton} onChange={(e) => setDraftContent({ ...draftContent, ctaBandButton: e.target.value })} /></div>
            </div>
            <div><label className="field-label">Showcase Description</label><textarea className="textarea" value={draftContent.showcaseDescription} onChange={(e) => setDraftContent({ ...draftContent, showcaseDescription: e.target.value })} /></div>
            <div><label className="field-label">Catalog Description</label><textarea className="textarea" value={draftContent.catalogDescription} onChange={(e) => setDraftContent({ ...draftContent, catalogDescription: e.target.value })} /></div>
            <div><label className="field-label">CTA Band Description</label><textarea className="textarea" value={draftContent.ctaBandDescription} onChange={(e) => setDraftContent({ ...draftContent, ctaBandDescription: e.target.value })} /></div>
            <button className="btn btn--primary" style={{ width: 'fit-content' }} onClick={persistContent}>
              <Save size={15} /> Save All Copy
            </button>
          </div>
        )}

        {/* 20 GB STORAGE ROUTER */}
        {section === 'storage' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <div className="panel-card" style={{ margin: 0 }}>
              <h1 className="display-h3" style={{ fontSize: '1.9rem', marginBottom: 8 }}>20 GB Free Dual-Pool Storage Router</h1>
              <p style={{ color: 'var(--ink-soft)', margin: '0 0 20px', fontSize: '0.9rem' }}>{storage.statusMessage}</p>

              <div style={{ display: 'grid', gap: 18 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
                    <strong>Pool 1 · Cloudflare R2</strong>
                    <span>{storage.r2UsedMb} MB / {storage.r2LimitMb} MB ({r2Pct.toFixed(1)}%)</span>
                  </div>
                  <div className="meter-bar"><div className="meter-fill" style={{ width: `${r2Pct}%` }} /></div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
                    <strong>Pool 2 · Backblaze B2 (Cloudflare CDN Proxy)</strong>
                    <span>{storage.b2UsedMb} MB / {storage.b2LimitMb} MB ({b2Pct.toFixed(1)}%)</span>
                  </div>
                  <div className="meter-bar"><div className="meter-fill" style={{ width: `${b2Pct}%`, background: '#235d42' }} /></div>
                </div>

                <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                  YouTube Unlisted Overflow Clips: <strong>{storage.youtubeCount}</strong> (unlimited 4K storage, \$0)
                </div>
              </div>
            </div>

            <div className="panel-card" style={{ margin: 0 }}>
              <h2 className="display-h3" style={{ marginBottom: 14 }}>Storage Endpoint URLs</h2>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Cloudflare R2 Public URL</label>
                  <input className="input" value={draftContent.storageConfig.r2PublicBaseUrl} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, r2PublicBaseUrl: e.target.value } })} />
                </div>
                <div>
                  <label className="field-label">Backblaze B2 Proxied URL</label>
                  <input className="input" value={draftContent.storageConfig.b2PublicBaseUrl} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, b2PublicBaseUrl: e.target.value } })} />
                </div>
                <div>
                  <label className="field-label">Cloudinary Cloud Name (Images Only)</label>
                  <input className="input" value={draftContent.storageConfig.cloudinaryCloudName} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, cloudinaryCloudName: e.target.value } })} />
                </div>
              </div>
              <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={persistContent}>
                <Save size={15} /> Save Storage Config
              </button>
            </div>
          </div>
        )}

        {/* SECURITY & PASSWORDS */}
        {section === 'security' && (
          <div className="form-grid-2">
            <div className="panel-card">
              <h2 className="display-h3" style={{ marginBottom: 12 }}>Developer Password (/dev-panel)</h2>
              <div style={{ display: 'grid', gap: 12 }}>
                <input type="password" className="input" placeholder="New password (min 8 chars)" value={devPass} onChange={(e) => setDevPass(e.target.value)} />
                <button
                  className="btn btn--primary btn--sm"
                  onClick={async () => {
                    const res = await changeRolePassword(mode, 'dev', devPass);
                    showToast(res.ok ? 'Developer password updated.' : res.error || 'Error');
                    if (res.ok) setDevPass('');
                  }}
                >
                  Update Developer Password
                </button>
              </div>
            </div>

            <div className="panel-card">
              <h2 className="display-h3" style={{ marginBottom: 12 }}>Owner Password (/control)</h2>
              <div style={{ display: 'grid', gap: 12 }}>
                <input type="password" className="input" placeholder="New password (min 8 chars)" value={ownerPass} onChange={(e) => setOwnerPass(e.target.value)} />
                <button
                  className="btn btn--accent btn--sm"
                  onClick={async () => {
                    const res = await changeRolePassword(mode, 'owner', ownerPass);
                    showToast(res.ok ? 'Owner password updated.' : res.error || 'Error');
                    if (res.ok) setOwnerPass('');
                  }}
                >
                  Update Owner Password
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
