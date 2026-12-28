import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, jsonResponse, sanitizeText, verifySession } from '../../_lib/security';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session || session.role !== 'dev') return jsonResponse({ error: 'Developer access required.' }, 403);

  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400); }

  const id = sanitizeText(b.id, 80) || `br_${crypto.randomUUID().slice(0, 8)}`;
  const name = sanitizeText(b.name, 140);
  if (!name) return jsonResponse({ error: 'Branch name is required.' }, 400);

  await env.DB
    .prepare(
      `INSERT OR REPLACE INTO branches (id, name, area, address, phone, whatsapp, hours, manager_name, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      name,
      sanitizeText(b.area, 100),
      sanitizeText(b.address, 260),
      sanitizeText(b.phone, 40),
      sanitizeText(b.whatsapp, 40),
      sanitizeText(b.hours, 120),
      sanitizeText(b.managerName, 100),
      b.isActive === false ? 0 : 1,
      Number(b.sortOrder || 0)
    )
    .run();

  return jsonResponse({ ok: true, id });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session || session.role !== 'dev') return jsonResponse({ error: 'Developer access required.' }, 403);

  const url = new URL(request.url);
  const id = sanitizeText(url.searchParams.get('id'), 80);
  if (!id) return jsonResponse({ error: 'Missing branch id.' }, 400);

  await env.DB.prepare('DELETE FROM branches WHERE id = ?').bind(id).run();
  return jsonResponse({ ok: true, id });
};
