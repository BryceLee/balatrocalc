import { jsonResponse, errorResponse, findActivePaidAccess } from '../_utils.js';
import { reconcile } from './_sync.js';

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  if (!body?.subscriptionId) return errorResponse('Missing subscriptionId');
  const row = await env.DB.prepare("SELECT * FROM subscriptions WHERE provider='paypal' AND subscription_id=?")
    .bind(body.subscriptionId).first();
  if (!row) return errorResponse('Subscription not found', 404);
  try {
    await reconcile(env, row);
  } catch {
    return errorResponse('PayPal payment verification pending. Please check subscription again.', 503);
  }
  const access = await findActivePaidAccess(env, row.email, row.feature_key, undefined, { membershipsOnly: true });
  return jsonResponse(access || { active:false, email:row.email, plan:row.plan, expiresAt:null });
}
