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
  Tag,
  Trash2,
  Type
} from 'lucide-react';
import {
  Branch,
  CategoryTag,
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
import { MediaUploadField } from './MediaUploadField';
import { FLOOR_OPTIONS, STORY_OPTIONS } from '../../data/defaultData';
import { geocodePlaceName, parseLatLngFromInput } from '../../lib/locationSearch';

type DevSection =
  | 'properties'
  | 'categories'
  | 'branches'
  | 'hero'
  | 'stats'
  | 'brand'
  | 'copy'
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
  const [propBranchFilter, setPropBranchFilter] = useState('all');
  const [propStatusFilter, setPropStatusFilter] = useState('all');
  const [editingProp, setEditingProp] = useState<Property | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatTone, setNewCatTone] = useState<CategoryTag['tone']>('amber');
  const [devPass, setDevPass] = useState('');
  const [ownerPass, setOwnerPass] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const categories = draftContent.categories || [];

  const getCategoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.label || slug;

  const getCategoryTone = (slug: string) =>
    categories.find((c) => c.slug === slug)?.tone || 'neutral';

  const filteredProps = useMemo(() => {
    return properties.filter((p) => {
      if (propBranchFilter !== 'all' && p.branchId !== propBranchFilter) return false;
      if (propStatusFilter !== 'all' && p.status !== propStatusFilter) return false;
      return true;
    });
  }, [properties, propBranchFilter, propStatusFilter]);

  const persistContent = async (override?: SiteContent) => {
    const target = override || draftContent;
    const res = await saveSiteContent(mode, target);
    if (res.ok) {
      await onDataChange();
      showToast('Saved successfully.');
    } else {
      showToast(res.error || 'Failed to save.');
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
      floorLabel: 'Ground Floor',
      roomName: `Room ${String(idx).padStart(2, '0')} · New Section`,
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

  const r2Pct = Math.min(100, (storage.r2UsedMb / storage.r2LimitMb) * 100);
  const b2Pct = Math.min(100, (storage.b2UsedMb / storage.b2LimitMb) * 100);

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar">
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#e5a93b', fontWeight: 700 }}>
            Developer CMS
          </div>
          <div className="nav__title" style={{ marginTop: 4 }}>{draftContent.brandName}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--dark-muted)', marginTop: 4 }}>
            Mode: {mode === 'live' ? 'Live Cloudflare D1 + R2' : 'Local Preview Storage'}
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          <button className={`panel-nav-btn ${section === 'properties' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('properties')}>
            <Film size={16} /> Properties & Videos
          </button>
          <button className={`panel-nav-btn ${section === 'categories' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('categories')}>
            <Tag size={16} /> Categories / Tags
          </button>
          <button className={`panel-nav-btn ${section === 'hero' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('hero')}>
            <LayoutTemplate size={16} /> Hero Video / Slides
          </button>
          <button className={`panel-nav-btn ${section === 'branches' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('branches')}>
            <Building2 size={16} /> Branches
          </button>
          <button className={`panel-nav-btn ${section === 'stats' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('stats')}>
            <SlidersHorizontal size={16} /> Stats Strip
          </button>
          <button className={`panel-nav-btn ${section === 'brand' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('brand')}>
            <Database size={16} /> Brand & WhatsApp
          </button>
          <button className={`panel-nav-btn ${section === 'copy' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('copy')}>
            <Type size={16} /> Section Copy
          </button>
          <button className={`panel-nav-btn ${section === 'storage' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('storage')}>
            <HardDrive size={16} /> 20 GB Storage Router
          </button>
          <button className={`panel-nav-btn ${section === 'security' ? 'panel-nav-btn--active' : ''}`} onClick={() => setSection('security')}>
            <KeyRound size={16} /> Passwords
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
        {toast && <div className="panel-toast">{toast}</div>}

        {/* PROPERTIES & ROOM VIDEOS */}
        {section === 'properties' && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div>
                <h1 className="display-h3" style={{ fontSize: '1.85rem' }}>Properties & Room-by-Room Videos</h1>
                <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                  Next auto-routed pool: <strong>{storage.nextUploadProvider.toUpperCase()}</strong> ({storage.totalUsedMb} MB / {storage.totalLimitMb} MB used)
                </p>
              </div>
              <button className="btn btn--primary btn--sm" onClick={startNewProperty}>
                <Plus size={15} /> Add Property
              </button>
            </div>

            {editingProp ? (
              <form
                className="panel-card"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editingProp.title.trim()) return;
                  const res = await saveProperty(mode, editingProp);
                  if (res.ok) {
                    setEditingProp(null);
                    await onDataChange();
                    showToast('Property & room videos saved.');
                  } else {
                    showToast(res.error || 'Error saving property.');
                  }
                }}
                style={{ display: 'grid', gap: 16 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="display-h3">Edit Property</h2>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditingProp(null)}>Cancel</button>
                </div>

                <div className="form-grid-2">
                  <div><label className="field-label">Title *</label><input className="input" required value={editingProp.title} onChange={(e) => setEditingProp({ ...editingProp, title: e.target.value })} /></div>
                  <div><label className="field-label">Price (PKR)</label><input className="input" value={editingProp.pricePkr} onChange={(e) => setEditingProp({ ...editingProp, pricePkr: e.target.value })} /></div>
                  <div>
                    <label className="field-label">Branch</label>
                    <select className="select" value={editingProp.branchId} onChange={(e) => setEditingProp({ ...editingProp, branchId: e.target.value })}>
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Category / Status</label>
                    <select className="select" value={editingProp.status} onChange={(e) => setEditingProp({ ...editingProp, status: e.target.value })}>
                      {categories.map((cat) => <option key={cat.id} value={cat.slug}>{cat.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Purpose</label>
                    <select className="select" value={editingProp.purpose} onChange={(e) => setEditingProp({ ...editingProp, purpose: e.target.value as Property['purpose'] })}>
                      <option value="sale">For Sale</option>
                      <option value="rent">For Rent</option>
                    </select>
                  </div>
                  <div><label className="field-label">Size</label><input className="input" value={editingProp.sizeLabel} onChange={(e) => setEditingProp({ ...editingProp, sizeLabel: e.target.value })} /></div>
                  <div><label className="field-label">Location</label><input className="input" value={editingProp.locationLabel} onChange={(e) => setEditingProp({ ...editingProp, locationLabel: e.target.value })} /></div>
                  <div><label className="field-label">Property Type</label><input className="input" value={editingProp.propertyType} onChange={(e) => setEditingProp({ ...editingProp, propertyType: e.target.value })} /></div>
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

                <div>
                  <label className="field-label">Optional Full 4K YouTube Unlisted URL</label>
                  <input className="input" value={editingProp.youtubeTourUrl} onChange={(e) => setEditingProp({ ...editingProp, youtubeTourUrl: e.target.value })} placeholder="https://youtube.com/watch?v=..." />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr) auto', gap: 12, alignItems: 'end' }}>
                  <div><label className="field-label">Beds</label><input type="number" className="input" value={editingProp.bedrooms} onChange={(e) => setEditingProp({ ...editingProp, bedrooms: Number(e.target.value) })} /></div>
                  <div><label className="field-label">Baths</label><input type="number" className="input" value={editingProp.bathrooms} onChange={(e) => setEditingProp({ ...editingProp, bathrooms: Number(e.target.value) })} /></div>
                  <div><label className="field-label">Cars</label><input type="number" className="input" value={editingProp.garages} onChange={(e) => setEditingProp({ ...editingProp, garages: Number(e.target.value) })} /></div>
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

                <div><label className="field-label">Summary</label><textarea className="textarea" value={editingProp.summary} onChange={(e) => setEditingProp({ ...editingProp, summary: e.target.value })} /></div>
                <div>
                  <label className="field-label">Highlights (comma separated)</label>
                  <input
                    className="input"
                    value={editingProp.highlights.join(', ')}
                    onChange={(e) => setEditingProp({ ...editingProp, highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 className="display-h3" style={{ fontSize: '1.3rem' }}>Room-by-Room Videos ({editingProp.rooms.length})</h3>
                    <button type="button" className="btn btn--outline btn--sm" onClick={addRoomToDraft}><Plus size={14} /> Add Room Section</button>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    {editingProp.rooms.map((rm, idx) => (
                      <div key={rm.id} className="panel-item-row" style={{ display: 'grid', gap: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>Section #{idx + 1}</strong>
                          <button type="button" onClick={() => setEditingProp({ ...editingProp, rooms: editingProp.rooms.filter((x) => x.id !== rm.id) })} style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#9c2720' }}>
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
                            <option value="r2">Pool 1: Cloudflare R2 (10 GB Free)</option>
                            <option value="b2">Pool 2: Backblaze B2 (10 GB Free)</option>
                            <option value="youtube">Overflow: YouTube Unlisted</option>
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

                        <div className="form-grid-2">
                          <input className="input" placeholder="Short subtitle" value={rm.subtitle} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, subtitle: e.target.value }; setEditingProp({ ...editingProp, rooms });
                          }} />
                          <input type="number" className="input" placeholder="Size (MB)" value={rm.sizeMb} onChange={(e) => {
                            const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, sizeMb: Number(e.target.value) }; setEditingProp({ ...editingProp, rooms });
                          }} />
                        </div>
                        <input className="input" placeholder="Short description" value={rm.description} onChange={(e) => {
                          const rooms = [...editingProp.rooms]; rooms[idx] = { ...rm, description: e.target.value }; setEditingProp({ ...editingProp, rooms });
                        }} />
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn--primary" style={{ width: 'fit-content' }}><Save size={15} /> Save Property</button>
              </form>
            ) : (
              <div className="panel-card">
                <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                  <select className="select" style={{ width: 200 }} value={propBranchFilter} onChange={(e) => setPropBranchFilter(e.target.value)}>
                    <option value="all">Filter: All Branches</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <select className="select" style={{ width: 190 }} value={propStatusFilter} onChange={(e) => setPropStatusFilter(e.target.value)}>
                    <option value="all">Filter: All Categories</option>
                    {categories.map((cat) => <option key={cat.id} value={cat.slug}>{cat.label}</option>)}
                  </select>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  {filteredProps.map((p) => (
                    <div key={p.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={p.coverImage} alt={p.title} style={{ width: 72, height: 50, objectFit: 'cover', borderRadius: 8 }} />
                        <div>
                          <strong>{p.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{p.pricePkr} · {p.sizeLabel} · {p.rooms.length} room clips</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className={`badge badge--tone-${getCategoryTone(p.status)}`}>{getCategoryLabel(p.status)}</span>
                        <button className="btn btn--outline btn--sm" onClick={() => setEditingProp(p)}>Edit</button>
                        <button className="btn btn--danger btn--sm" onClick={async () => {
                          if (!window.confirm('Delete this property?')) return;
                          await deleteProperty(mode, p.id);
                          await onDataChange();
                          showToast('Property deleted.');
                        }}><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* CATEGORIES */}
        {section === 'categories' && (
          <div className="panel-card">
            <h1 className="display-h3" style={{ fontSize: '1.8rem', marginBottom: 8 }}>Custom Categories / Status Tags</h1>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: '0 0 18px' }}>
              Create tags like <strong>Sold Out</strong>, <strong>Pre-Launch</strong>, or <strong>Hot Deal</strong>. They appear automatically as public filter pills.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const label = newCatLabel.trim();
                if (!label) return;
                const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                if (!slug || categories.some((c) => c.slug === slug)) { showToast('Category already exists.'); return; }
                const next = { ...draftContent, categories: [...categories, { id: `cat-${Date.now().toString(36)}`, slug, label, tone: newCatTone }] };
                setDraftContent(next);
                setNewCatLabel('');
                await persistContent(next);
              }}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}
            >
              <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Category name (e.g. Pre-Launch)" value={newCatLabel} onChange={(e) => setNewCatLabel(e.target.value)} />
              <select className="select" style={{ width: 140 }} value={newCatTone} onChange={(e) => setNewCatTone(e.target.value as CategoryTag['tone'])}>
                <option value="green">Green</option>
                <option value="amber">Amber</option>
                <option value="red">Red</option>
                <option value="neutral">Neutral</option>
              </select>
              <button className="btn btn--primary btn--sm" type="submit"><Plus size={14} /> Add</button>
            </form>

            <div style={{ display: 'grid', gap: 10 }}>
              {categories.map((cat) => (
                <div key={cat.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge badge--tone-${cat.tone}`}>{cat.label}</span>
                    <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>{cat.slug}</span>
                  </div>
                  <button
                    className="btn btn--outline btn--sm"
                    onClick={async () => {
                      const next = { ...draftContent, categories: categories.filter((c) => c.id !== cat.id) };
                      setDraftContent(next);
                      await persistContent(next);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HERO */}
        {section === 'hero' && (
          <div className="panel-card" style={{ display: 'grid', gap: 18 }}>
            <h1 className="display-h3" style={{ fontSize: '1.8rem' }}>Hero Background (Single Video or Slideshow)</h1>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Hero Mode</label>
                <select className="select" value={draftContent.heroMode} onChange={(e) => setDraftContent({ ...draftContent, heroMode: e.target.value as 'slideshow' | 'video' })}>
                  <option value="slideshow">Slideshow (Photos / Clips)</option>
                  <option value="video">Single Looping Video</option>
                </select>
              </div>
              <div>
                <label className="field-label">Hero Headline</label>
                <textarea className="textarea" style={{ minHeight: 54 }} value={draftContent.heroHeadline} onChange={(e) => setDraftContent({ ...draftContent, heroHeadline: e.target.value })} />
              </div>
            </div>

            {draftContent.heroMode === 'video' ? (
              <MediaUploadField
                mode={mode}
                label="Single Hero Video (.mp4)"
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
                        headline: 'New slide',
                        subline: '',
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

                {draftContent.heroSlides.map((slide, idx) => (
                  <div key={slide.id} className="panel-item-row" style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>Slide {idx + 1}</strong>
                      <button type="button" onClick={() => setDraftContent({ ...draftContent, heroSlides: draftContent.heroSlides.filter((s) => s.id !== slide.id) })} style={{ background: 'transparent', border: 0, cursor: 'pointer', color: '#9c2720' }}>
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
                        const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, imageUrl: url }; setDraftContent({ ...draftContent, heroSlides });
                      }}
                    />
                    <MediaUploadField
                      mode={mode}
                      label="Optional Slide Video (.mp4)"
                      value={slide.videoUrl || ''}
                      folder="hero"
                      accept="video/*"
                      onUploaded={(url) => {
                        const heroSlides = [...draftContent.heroSlides]; heroSlides[idx] = { ...slide, videoUrl: url }; setDraftContent({ ...draftContent, heroSlides });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <button className="btn btn--primary" style={{ width: 'fit-content' }} onClick={() => persistContent()}>
              <Save size={15} /> Save Hero Settings
            </button>
          </div>
        )}

        {/* BRANCHES */}
        {section === 'branches' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h1 className="display-h3" style={{ fontSize: '1.8rem' }}>Branches</h1>
              <button className="btn btn--primary btn--sm" onClick={() => setEditingBranch({
                id: `br-${Date.now().toString(36)}`, name: '', area: '', address: '', phone: '', whatsapp: '', hours: 'Mon – Sun · 10:00 AM – 8:00 PM', managerName: '', isActive: true, sortOrder: branches.length + 1
              })}>
                <Plus size={15} /> Add Branch
              </button>
            </div>
            {editingBranch ? (
              <form className="panel-card" onSubmit={async (e) => {
                e.preventDefault();
                if (!editingBranch.name.trim()) return;
                const res = await saveBranch(mode, editingBranch);
                if (res.ok) { setEditingBranch(null); await onDataChange(); showToast('Branch saved.'); }
              }} style={{ display: 'grid', gap: 14 }}>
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
                  <div key={b.id} className="panel-item-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{b.name}</strong> ({b.area})
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{b.address} · WA: {b.whatsapp}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn--outline btn--sm" onClick={() => setEditingBranch(b)}>Edit</button>
                      <button className="btn btn--danger btn--sm" onClick={async () => {
                        if (!window.confirm('Delete branch?')) return;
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

        {/* STATS */}
        {section === 'stats' && (
          <div className="panel-card">
            <h1 className="display-h3" style={{ fontSize: '1.8rem', marginBottom: 16 }}>Stats Strip</h1>
            <div style={{ display: 'grid', gap: 12 }}>
              {draftContent.stats.map((st, idx) => (
                <div key={st.id} className="form-grid-2">
                  <input className="input" value={st.value} onChange={(e) => { const stats = [...draftContent.stats]; stats[idx] = { ...st, value: e.target.value }; setDraftContent({ ...draftContent, stats }); }} />
                  <input className="input" value={st.label} onChange={(e) => { const stats = [...draftContent.stats]; stats[idx] = { ...st, label: e.target.value }; setDraftContent({ ...draftContent, stats }); }} />
                </div>
              ))}
            </div>
            <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={() => persistContent()}><Save size={15} /> Save Stats</button>
          </div>
        )}

        {/* BRAND */}
        {section === 'brand' && (
          <div className="panel-card">
            <h1 className="display-h3" style={{ fontSize: '1.8rem', marginBottom: 16 }}>Brand Identity & Global WhatsApp</h1>
            <div className="form-grid-2">
              <div><label className="field-label">Brand Name</label><input className="input" value={draftContent.brandName} onChange={(e) => setDraftContent({ ...draftContent, brandName: e.target.value })} /></div>
              <div><label className="field-label">Monogram</label><input className="input" value={draftContent.brandMonogram} onChange={(e) => setDraftContent({ ...draftContent, brandMonogram: e.target.value })} /></div>
              <div><label className="field-label">Tagline</label><input className="input" value={draftContent.brandTagline} onChange={(e) => setDraftContent({ ...draftContent, brandTagline: e.target.value })} /></div>
              <div><label className="field-label">City</label><input className="input" value={draftContent.officeCity} onChange={(e) => setDraftContent({ ...draftContent, officeCity: e.target.value })} /></div>
              <div><label className="field-label">Primary WhatsApp</label><input className="input" value={draftContent.primaryWhatsapp} onChange={(e) => setDraftContent({ ...draftContent, primaryWhatsapp: e.target.value })} /></div>
              <div><label className="field-label">Phone</label><input className="input" value={draftContent.primaryPhone} onChange={(e) => setDraftContent({ ...draftContent, primaryPhone: e.target.value })} /></div>
              <div><label className="field-label">Email</label><input className="input" value={draftContent.primaryEmail} onChange={(e) => setDraftContent({ ...draftContent, primaryEmail: e.target.value })} /></div>
              <div><label className="field-label">Copyright</label><input className="input" value={draftContent.footerCopyright} onChange={(e) => setDraftContent({ ...draftContent, footerCopyright: e.target.value })} /></div>
            </div>
            <div style={{ marginTop: 14 }}>
              <label className="field-label">Footer Blurb</label>
              <textarea className="textarea" value={draftContent.footerBlurb} onChange={(e) => setDraftContent({ ...draftContent, footerBlurb: e.target.value })} />
            </div>
            <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={() => persistContent()}><Save size={15} /> Save Brand Settings</button>
          </div>
        )}

        {/* COPY */}
        {section === 'copy' && (
          <div className="panel-card" style={{ display: 'grid', gap: 16 }}>
            <h1 className="display-h3" style={{ fontSize: '1.8rem' }}>Section Copy Editor</h1>
            <div className="form-grid-2">
              <div><label className="field-label">Showcase Eyebrow</label><input className="input" value={draftContent.showcaseEyebrow} onChange={(e) => setDraftContent({ ...draftContent, showcaseEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Showcase Title</label><input className="input" value={draftContent.showcaseTitle} onChange={(e) => setDraftContent({ ...draftContent, showcaseTitle: e.target.value })} /></div>
              <div><label className="field-label">Catalog Eyebrow</label><input className="input" value={draftContent.catalogEyebrow} onChange={(e) => setDraftContent({ ...draftContent, catalogEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Catalog Title</label><input className="input" value={draftContent.catalogTitle} onChange={(e) => setDraftContent({ ...draftContent, catalogTitle: e.target.value })} /></div>
              <div><label className="field-label">Branches Eyebrow</label><input className="input" value={draftContent.branchesEyebrow} onChange={(e) => setDraftContent({ ...draftContent, branchesEyebrow: e.target.value })} /></div>
              <div><label className="field-label">Branches Title</label><input className="input" value={draftContent.branchesTitle} onChange={(e) => setDraftContent({ ...draftContent, branchesTitle: e.target.value })} /></div>
              <div><label className="field-label">CTA Title</label><input className="input" value={draftContent.ctaBandTitle} onChange={(e) => setDraftContent({ ...draftContent, ctaBandTitle: e.target.value })} /></div>
              <div><label className="field-label">CTA Button</label><input className="input" value={draftContent.ctaBandButton} onChange={(e) => setDraftContent({ ...draftContent, ctaBandButton: e.target.value })} /></div>
            </div>
            <div><label className="field-label">Showcase Description</label><textarea className="textarea" value={draftContent.showcaseDescription} onChange={(e) => setDraftContent({ ...draftContent, showcaseDescription: e.target.value })} /></div>
            <div><label className="field-label">Catalog Description</label><textarea className="textarea" value={draftContent.catalogDescription} onChange={(e) => setDraftContent({ ...draftContent, catalogDescription: e.target.value })} /></div>
            <div><label className="field-label">CTA Description</label><textarea className="textarea" value={draftContent.ctaBandDescription} onChange={(e) => setDraftContent({ ...draftContent, ctaBandDescription: e.target.value })} /></div>
            <button className="btn btn--primary" style={{ width: 'fit-content' }} onClick={() => persistContent()}><Save size={15} /> Save All Copy</button>
          </div>
        )}

        {/* STORAGE */}
        {section === 'storage' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <div className="panel-card" style={{ margin: 0 }}>
              <h1 className="display-h3" style={{ fontSize: '1.8rem', marginBottom: 8 }}>20 GB Free Dual-Pool Storage Router</h1>
              <p style={{ color: 'var(--ink-soft)', margin: '0 0 20px', fontSize: '0.9rem' }}>{storage.statusMessage}</p>
              <div style={{ display: 'grid', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
                    <strong>Pool 1 · Cloudflare R2</strong>
                    <span>{storage.r2UsedMb} MB / {storage.r2LimitMb} MB ({r2Pct.toFixed(1)}%)</span>
                  </div>
                  <div className="meter-bar"><div className="meter-fill" style={{ width: `${r2Pct}%` }} /></div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 6 }}>
                    <strong>Pool 2 · Backblaze B2 (Cloudflare CDN)</strong>
                    <span>{storage.b2UsedMb} MB / {storage.b2LimitMb} MB ({b2Pct.toFixed(1)}%)</span>
                  </div>
                  <div className="meter-bar"><div className="meter-fill" style={{ width: `${b2Pct}%`, background: '#155c3c' }} /></div>
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                  YouTube Unlisted Overflow Clips: <strong>{storage.youtubeCount}</strong>
                </div>
              </div>
            </div>

            <div className="panel-card" style={{ margin: 0 }}>
              <h2 className="display-h3" style={{ marginBottom: 14 }}>Storage Endpoint URLs</h2>
              <div className="form-grid-2">
                <div><label className="field-label">R2 Public URL</label><input className="input" value={draftContent.storageConfig.r2PublicBaseUrl} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, r2PublicBaseUrl: e.target.value } })} /></div>
                <div><label className="field-label">B2 Proxied URL</label><input className="input" value={draftContent.storageConfig.b2PublicBaseUrl} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, b2PublicBaseUrl: e.target.value } })} /></div>
                <div><label className="field-label">Cloudinary Cloud Name</label><input className="input" value={draftContent.storageConfig.cloudinaryCloudName} onChange={(e) => setDraftContent({ ...draftContent, storageConfig: { ...draftContent.storageConfig, cloudinaryCloudName: e.target.value } })} /></div>
              </div>
              <button className="btn btn--primary" style={{ marginTop: 16 }} onClick={() => persistContent()}><Save size={15} /> Save Storage Config</button>
            </div>
          </div>
        )}

        {/* PASSWORDS */}
        {section === 'security' && (
          <div className="form-grid-2">
            <div className="panel-card">
              <h2 className="display-h3" style={{ marginBottom: 12 }}>Developer Password (/developer)</h2>
              <div style={{ display: 'grid', gap: 12 }}>
                <input type="password" className="input" placeholder="New password (min 8 chars)" value={devPass} onChange={(e) => setDevPass(e.target.value)} />
                <button className="btn btn--primary btn--sm" onClick={async () => {
                  const res = await changeRolePassword(mode, 'dev', devPass);
                  showToast(res.ok ? 'Developer password updated.' : res.error || 'Error');
                  if (res.ok) setDevPass('');
                }}>Update Developer Password</button>
              </div>
            </div>
            <div className="panel-card">
              <h2 className="display-h3" style={{ marginBottom: 12 }}>Owner Password (/control)</h2>
              <div style={{ display: 'grid', gap: 12 }}>
                <input type="password" className="input" placeholder="New password (min 8 chars)" value={ownerPass} onChange={(e) => setOwnerPass(e.target.value)} />
                <button className="btn btn--accent btn--sm" onClick={async () => {
                  const res = await changeRolePassword(mode, 'owner', ownerPass);
                  showToast(res.ok ? 'Owner password updated.' : res.error || 'Error');
                  if (res.ok) setOwnerPass('');
                }}>Update Owner Password</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
