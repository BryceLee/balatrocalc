import { jsonResponse, errorResponse, normalizeEmail, findActivePaidAccess } from './_utils.js';
import { openSubscriptions, reconcile } from './paypal/_sync.js';

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const email = normalizeEmail(params.get('email'));
  const feature = (params.get('feature') || '').trim().toLowerCase();
  if (!email || !feature) return errorResponse('Missing email or feature');
  const paid = () => findActivePaidAccess(env, email, feature, undefined, { membershipsOnly: true });
  let access = await paid();
  let failed = false;
  if (!access) {
    const { results } = await openSubscriptions(env, email, feature);
    for (const row of results) {
      try {
        await reconcile(env, row);
      } catch {
        failed = true;
      }
    }
    access = await paid();
  }
  if (access) return jsonResponse(access);
  if (failed) return errorResponse('Could not verify PayPal access. Please retry.', 503);
  return jsonResponse({ active: false, email, feature });
}
