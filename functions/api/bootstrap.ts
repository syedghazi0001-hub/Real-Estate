import { ensureDatabase } from '../_lib/db';
import { Env, jsonResponse } from '../_lib/security';
import { getStorageSummary } from '../_lib/storage';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  await ensureDatabase(env);

  const [contentRow, branchesRes, propsRes, videosRes, storage] = await Promise.all([
    env.DB.prepare('SELECT data_json FROM site_content WHERE id = 1').first<{ data_json: string }>(),
    env.DB.prepare('SELECT * FROM branches WHERE is_active = 1 ORDER BY sort_order ASC, name ASC').all(),
    env.DB.prepare('SELECT * FROM properties ORDER BY sort_order ASC, created_at DESC').all(),
    env.DB.prepare('SELECT * FROM room_videos ORDER BY sort_order ASC, created_at ASC').all(),
    getStorageSummary(env.DB)
  ]);

  const videosByProp = new Map<string, unknown[]>();
  for (const v of (videosRes.results || []) as Record<string, unknown>[]) {
    const pid = String(v.property_id || '');
    if (!videosByProp.has(pid)) videosByProp.set(pid, []);
    videosByProp.get(pid)!.push({
      id: v.id,
      propertyId: v.property_id,
      floorLabel: String(v.floor_label || ''),
      roomName: v.room_name,
      subtitle: v.subtitle,
      description: v.description,
      provider: v.provider,
      videoUrl: v.video_url,
      posterUrl: v.poster_url,
      sizeMb: Number(v.size_mb || 0),
      durationSec: Number(v.duration_sec || 0),
      sortOrder: Number(v.sort_order || 0)
    });
  }

  const properties = ((propsRes.results || []) as Record<string, unknown>[]).map((p) => {
    let gallery: string[] = [];
    let highlights: string[] = [];
    let specs: Record<string, unknown> = {};
    try { gallery = JSON.parse(String(p.gallery_json || '[]')); } catch {}
    try { highlights = JSON.parse(String(p.highlights_json || '[]')); } catch {}
    try { specs = JSON.parse(String(p.specs_json || '{}')); } catch {}
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      branchId: p.branch_id,
      purpose: p.purpose,
      propertyType: p.property_type,
      status: p.status,
      featured: Boolean(p.featured),
      pricePkr: p.price_pkr,
      sizeLabel: p.size_label,
      bedrooms: Number(p.bedrooms || 0),
      bathrooms: Number(p.bathrooms || 0),
      garages: Number(p.garages || 0),
      stories: String(specs.stories || ''),
      coveredAreaSqFt: String(specs.coveredAreaSqFt || ''),
      dimensions: String(specs.dimensions || ''),
      facing: String(specs.facing || ''),
      roadWidth: String(specs.roadWidth || ''),
      isCorner: Boolean(specs.isCorner),
      furnishing: String(specs.furnishing || ''),
      possession: String(specs.possession || ''),
      locationLabel: p.location_label,
      lat: typeof specs.lat === 'number' ? specs.lat : undefined,
      lng: typeof specs.lng === 'number' ? specs.lng : undefined,
      summary: p.summary,
      coverImage: p.cover_image,
      gallery,
      highlights,
      youtubeTourUrl: p.youtube_tour_url || '',
      sortOrder: Number(p.sort_order || 0),
      rooms: videosByProp.get(String(p.id)) || []
    };
  });

  const branches = ((branchesRes.results || []) as Record<string, unknown>[]).map((b) => ({
    id: b.id,
    name: b.name,
    area: b.area,
    address: b.address,
    phone: b.phone,
    whatsapp: b.whatsapp,
    hours: b.hours,
    managerName: b.manager_name,
    isActive: Boolean(b.is_active),
    sortOrder: Number(b.sort_order || 0)
  }));

  let siteContent: unknown = null;
  if (contentRow?.data_json) {
    try { siteContent = JSON.parse(contentRow.data_json); } catch {}
  }

  return jsonResponse({
    mode: 'live',
    siteContent,
    branches,
    properties,
    storage
  });
};
