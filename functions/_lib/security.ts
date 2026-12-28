// Security primitives for Cloudflare Pages Functions (Web Crypto API)
// Enforces: PBKDF2-SHA256 hashing, HMAC-SHA256 cookies, D1 sliding-window rate limits, spam shield, strict sanitization.

export interface Env {
  DB: D1Database;
  VIDEO_BUCKET?: R2Bucket;
  SESSION_SECRET?: string;
  DEFAULT_DEV_PASSWORD?: string;
  DEFAULT_OWNER_PASSWORD?: string;
  R2_PUBLIC_BASE_URL?: string;
  B2_PUBLIC_BASE_URL?: string;
  CLOUDINARY_CLOUD_NAME?: string;
}

const COOKIE_NAME = 'fsd_re_session';
const SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours
const PBKDF2_ITERATIONS = 100000;

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function sanitizeText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeUrl(value: unknown, maxLen = 800): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim().slice(0, maxLen);
  if (!cleaned) return '';
  if (cleaned.startsWith('/')) return cleaned;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return cleaned;
    }
    return '';
  } catch {
    return '';
  }
}

export function checkSpamShield(payload: Record<string, unknown>, fieldsToCheck: string[]): { ok: boolean; silentFakeSuccess?: boolean; reason?: string } {
  // Hidden honeypot
  if (typeof payload.website_url === 'string' && payload.website_url.trim().length > 0) {
    return { ok: false, silentFakeSuccess: true, reason: 'honeypot' };
  }
  // Minimum submit time check (1.2s)
  const startedAt = Number(payload.form_started_at || 0);
  if (startedAt > 0 && Date.now() - startedAt < 1200) {
    return { ok: false, reason: 'Form submitted too quickly. Please wait a moment and try again.' };
  }
  const spamPattern = /(https?:\/\/|www\.|<script|javascript:|(.)\2{9,})/i;
  for (const key of fieldsToCheck) {
    const val = String(payload[key] ?? '');
    if (spamPattern.test(val)) {
      return { ok: false, reason: `Invalid text or link detected in ${key}.` };
    }
  }
  return { ok: true };
}

export async function hashPassword(password: string, existingSalt?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = existingSalt ? fromHex(existingSalt) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return { hash: toHex(derived), salt: toHex(saltBytes) };
}

export async function verifyPassword(password: string, storedHash: string, storedSalt: string): Promise<boolean> {
  const computed = await hashPassword(password, storedSalt);
  return timingSafeEqual(computed.hash, storedHash);
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSession(role: 'owner' | 'dev', secret: string): Promise<string> {
  const payload = {
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    nonce: toHex(crypto.getRandomValues(new Uint8Array(8)))
  };
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded));
  const sigHex = toHex(sig);
  return `${encoded}.${sigHex}`;
}

export async function verifySession(request: Request, secret: string): Promise<{ role: 'owner' | 'dev'; exp: number } | null> {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;
  const token = match.slice(COOKIE_NAME.length + 1);
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sigHex] = parts;
  const key = await getHmacKey(secret);
  const expected = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded));
  if (!timingSafeEqual(toHex(expected), sigHex)) return null;
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const parsed = JSON.parse(atob(padded));
    if (!parsed || (parsed.role !== 'owner' && parsed.role !== 'dev')) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { role: parsed.role, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function buildSessionCookie(token: string, maxAge = SESSION_TTL_SEC): string {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function getClientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown';
}

export async function checkRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const now = Math.floor(Date.now() / 1000);
  // Prune stale rows on ~5% of calls to keep DB compact
  if (Math.random() < 0.05) {
    await db.prepare('DELETE FROM rate_limits WHERE win_start < ?').bind(now - 7200).run();
  }
  const existing = await db.prepare('SELECT cnt, win_start FROM rate_limits WHERE k = ?').bind(key).first<{ cnt: number; win_start: number }>();
  if (!existing || now - existing.win_start >= windowSec) {
    await db
      .prepare('INSERT OR REPLACE INTO rate_limits (k, cnt, win_start, meta) VALUES (?, 1, ?, ?)')
      .bind(key, now, '')
      .run();
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.cnt >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, windowSec - (now - existing.win_start)) };
  }
  await db.prepare('UPDATE rate_limits SET cnt = cnt + 1 WHERE k = ?').bind(key).run();
  return { allowed: true, retryAfterSec: 0 };
}

export async function clearRateLimit(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM rate_limits WHERE k = ?').bind(key).run();
}

export function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {})
    }
  });
}

export function getSessionSecret(env: Env): string {
  // Always set SESSION_SECRET in Cloudflare Pages Environment Variables for production!
  return env.SESSION_SECRET || 'fsd-real-estate-change-this-secret-in-cloudflare-env-2026';
}
