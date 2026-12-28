import { Env } from '../_lib/security';

export const onRequestGet: PagesFunction<Env> = async ({ params, env, request }) => {
  if (!env.VIDEO_BUCKET) {
    return new Response('Storage bucket not configured.', { status: 404 });
  }

  const rawKey = params.key;
  const key = Array.isArray(rawKey) ? rawKey.join('/') : String(rawKey || '');
  if (!key || key.includes('..')) {
    return new Response('Invalid media key.', { status: 400 });
  }

  const rangeHeader = request.headers.get('Range');
  const object = await env.VIDEO_BUCKET.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!object) {
    return new Response('File not found.', { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  if (rangeHeader && 'range' in object && object.range) {
    const r = object.range as { offset?: number; length?: number };
    const start = r.offset ?? 0;
    const len = r.length ?? object.size - start;
    const end = start + len - 1;
    headers.set('Content-Range', `bytes ${start}-${end}/${object.size}`);
    headers.set('Content-Length', String(len));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set('Content-Length', String(object.size));
  return new Response(object.body, { status: 200, headers });
};
