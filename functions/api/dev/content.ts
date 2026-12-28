import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, jsonResponse, verifySession } from '../../_lib/security';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session || session.role !== 'dev') return jsonResponse({ error: 'Developer access required.' }, 403);

  const row = await env.DB.prepare('SELECT data_json, updated_at FROM site_content WHERE id = 1').first<{ data_json: string; updated_at: number }>();
  if (!row) return jsonResponse({ siteContent: null, updatedAt: 0 });
  return jsonResponse({ siteContent: JSON.parse(row.data_json), updatedAt: row.updated_at });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session || session.role !== 'dev') return jsonResponse({ error: 'Developer access required.' }, 403);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400); }

  const serialized = JSON.stringify(body.siteContent || {});
  if (serialized.length > 200000) {
    return jsonResponse({ error: 'Content payload too large.' }, 400);
  }

  const now = Date.now();
  await env.DB
    .prepare('INSERT OR REPLACE INTO site_content (id, data_json, updated_at) VALUES (1, ?, ?)')
    .bind(serialized, now)
    .run();

  return jsonResponse({ ok: true, updatedAt: now });
};
