import { Env, getSessionSecret, jsonResponse, verifySession } from '../../_lib/security';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await verifySession(request, getSessionSecret(env));
  if (!session) {
    return jsonResponse({ authenticated: false, role: null }, 200);
  }
  return jsonResponse({ authenticated: true, role: session.role, exp: session.exp }, 200);
};
