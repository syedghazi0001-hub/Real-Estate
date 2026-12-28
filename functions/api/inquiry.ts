import { ensureDatabase } from '../_lib/db';
import {
  Env,
  checkRateLimit,
  checkSpamShield,
  getClientIp,
  jsonResponse,
  sanitizeText
} from '../_lib/security';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);

  const ip = getClientIp(request);
  const rl = await checkRateLimit(env.DB, `inquiry:${ip}`, 25, 600);
  if (!rl.allowed) {
    return jsonResponse(
      { error: 'Too many requests. Please wait before submitting again.', code: 'RATE_LIMITED', retry_after_sec: rl.retryAfterSec },
      429
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
  }

  const spam = checkSpamShield(body, ['fullName', 'phone', 'message']);
  if (!spam.ok) {
    if (spam.silentFakeSuccess) {
      return jsonResponse({ ok: true, id: 'accepted' }, 200);
    }
    return jsonResponse({ error: spam.reason || 'Blocked by spam filter.' }, 400);
  }

  const fullName = sanitizeText(body.fullName, 120);
  const phone = sanitizeText(body.phone, 40);
  const message = sanitizeText(body.message, 800);
  const propertyId = sanitizeText(body.propertyId, 100);
  const propertyTitle = sanitizeText(body.propertyTitle, 180);
  const branchId = sanitizeText(body.branchId, 100);
  const inquiryType = sanitizeText(body.inquiryType || 'general', 40);
  const preferredDate = sanitizeText(body.preferredDate, 20);
  const idempotencyKey = sanitizeText(body.idempotencyKey, 120) || crypto.randomUUID();

  if (fullName.length < 2) {
    return jsonResponse({ error: 'Please enter your full name.' }, 400);
  }
  if (phone.replace(/\D/g, '').length < 9) {
    return jsonResponse({ error: 'Please enter a valid phone or WhatsApp number.' }, 400);
  }
  if (message.length < 4) {
    return jsonResponse({ error: 'Please add a short note about what you are looking for.' }, 400);
  }

  if (preferredDate) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(preferredDate);
    if (!m) return jsonResponse({ error: 'Invalid preferred date format.' }, 400);
    const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (dt.getUTCFullYear() !== Number(m[1]) || dt.getUTCMonth() !== Number(m[2]) - 1 || dt.getUTCDate() !== Number(m[3])) {
      return jsonResponse({ error: 'Preferred date is not a valid calendar date.' }, 400);
    }
  }

  const existing = await env.DB
    .prepare('SELECT id FROM inquiries WHERE idempotency_key = ?')
    .bind(idempotencyKey)
    .first<{ id: string }>();

  if (existing) {
    return jsonResponse({ ok: true, id: existing.id, duplicate: true }, 200);
  }

  const id = `inq_${crypto.randomUUID().slice(0, 12)}`;
  await env.DB
    .prepare(
      `INSERT INTO inquiries
        (id, idempotency_key, property_id, property_title, branch_id, full_name, phone, inquiry_type, preferred_date, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`
    )
    .bind(id, idempotencyKey, propertyId, propertyTitle, branchId, fullName, phone, inquiryType, preferredDate, message, Date.now())
    .run();

  return jsonResponse({ ok: true, id }, 201);
};
