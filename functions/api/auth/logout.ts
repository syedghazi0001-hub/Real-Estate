import { clearSessionCookie, jsonResponse } from '../../_lib/security';

export const onRequestPost: PagesFunction = async () => {
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
};
