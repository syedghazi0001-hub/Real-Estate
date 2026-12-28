import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, jsonResponse, sanitizeText, verifySession } from '../../_lib/security';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

  const res = await env.DB
    .prepare('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 200')
    .all();

  const items = ((res.results || []) as Record<string, unknown>[]).map((r) => ({
    id: r.id,
    propertyId: r.property_id || '',
    propertyTitle: r.property_title || '',
    branchId: r.branch_id || '',
    fullName: r.full_name,
    phone: r.phone,
    inquiryType: r.inquiry_type,
    preferredDate: r.preferred_date || '',
    message: r.message,
    status: r.status,
    createdAt: Number(r.created_at || 0)
  }));

  return jsonResponse({ inquiries: items });
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400); }

  const id = sanitizeText(body.id, 80);
  const status = sanitizeText(body.status, 30);
  const allowed = ['new', 'contacted', 'visit_scheduled', 'closed'];
  if (!id || !allowed.includes(status)) {
    return jsonResponse({ error: 'Invalid inquiry ID or status.' }, 400);
  }

  await env.DB.prepare('UPDATE inquiries SET status = ? WHERE id = ?').bind(status, id).run();
  return jsonResponse({ ok: true, id, status });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) return jsonResponse({ error: 'Unauthorized' }, 401);

  const url = new URL(request.url);
  const id = sanitizeText(url.searchParams.get('id'), 80);
  if (!id) return jsonResponse({ error: 'Missing inquiry id.' }, 400);

  await env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true, id });
};
