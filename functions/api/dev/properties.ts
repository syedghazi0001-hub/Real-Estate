import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, jsonResponse, sanitizeText, sanitizeUrl, verifySession } from '../../_lib/security';
import { getStorageSummary } from '../../_lib/storage';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

  let p: Record<string, unknown>;
  try { p = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400); }

  const id = sanitizeText(p.id, 80) || `prop_${crypto.randomUUID().slice(0, 10)}`;
  const title = sanitizeText(p.title, 180);
  if (!title) return jsonResponse({ error: 'Property title is required.' }, 400);

  const slug = sanitizeText(p.slug, 180) || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + id.slice(-4);
  const now = Date.now();
  const status = sanitizeText(p.status || 'available', 40).toLowerCase() || 'available';
  const purpose = sanitizeText(p.purpose, 10) === 'rent' ? 'rent' : 'sale';

  const specs = {
    stories: sanitizeText(p.stories, 60),
    coveredAreaSqFt: sanitizeText(p.coveredAreaSqFt, 40),
    dimensions: sanitizeText(p.dimensions, 40),
    facing: sanitizeText(p.facing, 60),
    roadWidth: sanitizeText(p.roadWidth, 40),
    isCorner: Boolean(p.isCorner),
    furnishing: sanitizeText(p.furnishing, 40),
    possession: sanitizeText(p.possession, 60),
    lat: typeof p.lat === 'number' && Number.isFinite(p.lat) ? p.lat : undefined,
    lng: typeof p.lng === 'number' && Number.isFinite(p.lng) ? p.lng : undefined
  };

  await env.DB
    .prepare(
      `INSERT OR REPLACE INTO properties
        (id, slug, title, branch_id, purpose, property_type, status, featured, price_pkr, size_label, bedrooms, bathrooms, garages, location_label, summary, cover_image, gallery_json, highlights_json, specs_json, youtube_tour_url, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      slug,
      title,
      sanitizeText(p.branchId, 80),
      purpose,
      sanitizeText(p.propertyType || 'House', 60),
      status,
      p.featured ? 1 : 0,
      sanitizeText(p.pricePkr, 60),
      sanitizeText(p.sizeLabel, 60),
      Math.max(0, Math.min(50, Number(p.bedrooms || 0))),
      Math.max(0, Math.min(50, Number(p.bathrooms || 0))),
      Math.max(0, Math.min(30, Number(p.garages || 0))),
      sanitizeText(p.locationLabel, 140),
      sanitizeText(p.summary, 1200),
      sanitizeUrl(p.coverImage),
      JSON.stringify(Array.isArray(p.gallery) ? p.gallery.map((u) => sanitizeUrl(u)).filter(Boolean) : []),
      JSON.stringify(Array.isArray(p.highlights) ? p.highlights.map((h) => sanitizeText(h, 120)).filter(Boolean) : []),
      JSON.stringify(specs),
      sanitizeUrl(p.youtubeTourUrl),
      Number(p.sortOrder || 0),
      Number(p.createdAt || now),
      now
    )
    .run();

  await env.DB.prepare('DELETE FROM room_videos WHERE property_id = ?').bind(id).run();
  const storage = await getStorageSummary(env.DB);
  const rooms = Array.isArray(p.rooms) ? (p.rooms as Record<string, unknown>[]) : [];

  const batch: D1PreparedStatement[] = [];
  rooms.forEach((r, idx) => {
    const rid = sanitizeText(r.id, 80) || `room_${crypto.randomUUID().slice(0, 10)}`;
    const rawProvider = sanitizeText(r.provider, 20);
    const provider =
      rawProvider === 'r2' || rawProvider === 'b2' || rawProvider === 'youtube'
        ? rawProvider
        : storage.nextUploadProvider;

    batch.push(
      env.DB.prepare(
        `INSERT INTO room_videos (id, property_id, floor_label, room_name, subtitle, description, provider, video_url, poster_url, size_mb, duration_sec, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        rid,
        id,
        sanitizeText(r.floorLabel, 50),
        sanitizeText(r.roomName || `Room ${idx + 1}`, 120),
        sanitizeText(r.subtitle, 160),
        sanitizeText(r.description, 600),
        provider,
        sanitizeUrl(r.videoUrl),
        sanitizeUrl(r.posterUrl),
        Math.max(0, Number(r.sizeMb || 0)),
        Math.max(0, Number(r.durationSec || 0)),
        Number(r.sortOrder ?? idx),
        now
      )
    );
  });

  if (batch.length > 0) await env.DB.batch(batch);
  return jsonResponse({ ok: true, id });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

  const url = new URL(request.url);
  const id = sanitizeText(url.searchParams.get('id'), 80);
  if (!id) return jsonResponse({ error: 'Missing property id.' }, 400);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM room_videos WHERE property_id = ?').bind(id),
    env.DB.prepare('DELETE FROM properties WHERE id = ?').bind(id)
  ]);

  return jsonResponse({ ok: true, id });
};
