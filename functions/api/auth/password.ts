import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, hashPassword, jsonResponse, sanitizeText, verifySession } from '../../_lib/security';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON.' }, 400);
  }

  const targetRaw = sanitizeText(body.targetRole, 16);
  const targetRole: 'owner' | 'dev' | null = targetRaw === 'owner' || targetRaw === 'dev' ? targetRaw : null;
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!targetRole) {
    return jsonResponse({ error: 'Invalid target role.' }, 400);
  }
  // Owners can only change their own password; Developers can change both
  if (session.role === 'owner' && targetRole !== 'owner') {
    return jsonResponse({ error: 'Forbidden' }, 403);
  }
  if (newPassword.length < 8) {
    return jsonResponse({ error: 'Password must be at least 8 characters long.' }, 400);
  }

  const { hash, salt } = await hashPassword(newPassword);
  await env.DB
    .prepare('INSERT OR REPLACE INTO auth_credentials (role, password_hash, salt, updated_at) VALUES (?, ?, ?, ?)')
    .bind(targetRole, hash, salt, Date.now())
    .run();

  return jsonResponse({ ok: true, targetRole });
};
