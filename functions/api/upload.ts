import { ensureDatabase } from '../_lib/db';
import { Env, getSessionSecret, jsonResponse, verifySession } from '../_lib/security';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) {
    return jsonResponse({ error: 'Unauthorized. Please sign in first.' }, 401);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ error: 'Invalid upload request.' }, 400);
  }

  const file = form.get('file');
  const folder = String(form.get('folder') || 'media').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'media';

  if (!(file instanceof File)) {
    return jsonResponse({ error: 'No file selected.' }, 400);
  }

  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isVideo && !isImage) {
    return jsonResponse({ error: 'Only image and video files are allowed.' }, 400);
  }

  const maxBytes = isVideo ? 150 * 1024 * 1024 : 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    return jsonResponse({ error: isVideo ? 'Video must be under 150 MB (compress to 1080p first).' : 'Image must be under 15 MB.' }, 400);
  }

  if (!env.VIDEO_BUCKET) {
    return jsonResponse(
      {
        error: 'Cloudflare R2 bucket (VIDEO_BUCKET) is not bound yet. Bind it in Cloudflare Pages -> Settings -> Bindings -> Add R2 bucket.',
        code: 'R2_NOT_BOUND'
      },
      503
    );
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-60);
  const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;

  await env.VIDEO_BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: {
      contentType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
      cacheControl: 'public, max-age=31536000, immutable'
    }
  });

  const base = (env.R2_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  const useCustomDomain = base && !base.includes('yourdomain.com');
  const url = useCustomDomain ? `${base}/${key}` : `/api/media/${key}`;

  return jsonResponse({
    ok: true,
    key,
    url,
    provider: 'r2',
    sizeMb: Math.round((file.size / (1024 * 1024)) * 10) / 10,
    contentType: file.type
  });
};
