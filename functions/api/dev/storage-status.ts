import { ensureDatabase } from '../../_lib/db';
import { Env, getSessionSecret, jsonResponse, verifySession } from '../../_lib/security';
import { getStorageSummary } from '../../_lib/storage';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await ensureDatabase(env);
  const session = await verifySession(request, getSessionSecret(env));
  if (!session || session.role !== 'dev') return jsonResponse({ error: 'Developer access required.' }, 403);

  const summary = await getStorageSummary(env.DB);
  return jsonResponse({ storage: summary });
};
