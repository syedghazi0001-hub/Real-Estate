import { ensureDatabase } from '../../_lib/db';
import {
  Env,
  buildSessionCookie,
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  getSessionSecret,
  jsonResponse,
  sanitizeText,
  signSession,
  verifyPassword
} from '../../_lib/security';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, 400);
  }

  const roleRaw = sanitizeText(body.role, 16);
  const role: 'owner' | 'dev' | null = roleRaw === 'owner' || roleRaw === 'dev' ? roleRaw : null;
  const password = typeof body.password === 'string' ? body.password : '';

  if (!role || !password) {
    return jsonResponse({ error: 'Role and password are required.' }, 400);
  }

  const ip = getClientIp(request);
  const rlKey = `login:${role}:${ip}`;
  const rl = await checkRateLimit(env.DB, rlKey, 5, 900); // 5 attempts / 15 minutes
  if (!rl.allowed) {
    return jsonResponse(
      {
        error: 'Too many failed attempts. Login temporarily locked.',
        code: 'RATE_LIMITED',
        retry_after_sec: rl.retryAfterSec
      },
      429
    );
  }

  const cred = await env.DB
    .prepare('SELECT password_hash, salt FROM auth_credentials WHERE role = ?')
    .bind(role)
    .first<{ password_hash: string; salt: string }>();

  if (!cred) {
    return jsonResponse({ error: 'Credentials not initialized.' }, 500);
  }

  const valid = await verifyPassword(password, cred.password_hash, cred.salt);
  if (!valid) {
    return jsonResponse({ error: 'Incorrect password.' }, 401);
  }

  await clearRateLimit(env.DB, rlKey);
  const token = await signSession(role, getSessionSecret(env));
  return jsonResponse({ ok: true, role }, 200, { 'Set-Cookie': buildSessionCookie(token) });
};
