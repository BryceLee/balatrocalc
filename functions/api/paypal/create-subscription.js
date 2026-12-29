import { openSubscriptions, reconcile } from './_sync.js';
import {
  jsonResponse,
  errorResponse,
  normalizeEmail,
  planConfig,
  getCheckoutContext,
  getPaypalAccessToken,
  paypalApiBase,
  getReturnUrls,
  nowIso,
  findActivePaidAccess
} from '../_utils.js';

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  if (!body || !body.email || !body.plan) {
    return errorResponse('Missing email or plan');
  }

  const plan = body.plan;
  const email = normalizeEmail(body.email);
  const config = planConfig(plan);
  if (!config) return errorResponse('Invalid plan');
  if (config.period !== 'monthly' && config.period !== 'yearly') {
    return errorResponse('Invalid subscription plan');
  }

  if (!email) return errorResponse('Missing email');
  const owner = crypto.randomUUID();
  // The lease covers both monthly and yearly checkout. Keep the PayPal request
  // ID across ambiguous failures so a retry cannot create a second agreement.
  const lock = await env.DB.prepare(`INSERT INTO paypal_checkout_locks
    (email,feature_key,owner,lease_until,request_id,plan)
    VALUES (?,?,?,unixepoch()+120,?,?)
    ON CONFLICT(email,feature_key) DO UPDATE SET owner=excluded.owner,lease_until=excluded.lease_until,
      plan=excluded.plan,request_id=CASE WHEN plan=excluded.plan THEN request_id ELSE excluded.request_id END
    WHERE lease_until<=unixepoch() AND (plan=excluded.plan OR lease_until < unixepoch()-86400) RETURNING request_id`)
    .bind(email, config.feature, owner, crypto.randomUUID(), plan).first();
  if (!lock) return errorResponse('Subscription checkout in progress. Check subscription before retrying.', 409);

  const attempt = { owner, requestId: lock.request_id, uncertain: false };
  try {
    return await checkout({ request, env, body, email, plan, config, attempt });
  } catch (error) {
    console.error('PayPal checkout verification failed', error.message);
    return errorResponse('Unable to verify PayPal. Please retry shortly.', 503);
  } finally {
    if (!attempt.uncertain) {
      await env.DB.prepare('DELETE FROM paypal_checkout_locks WHERE email=? AND feature_key=? AND owner=?')
        .bind(email, config.feature, owner).run();
    }
  }
}

async function checkout({ request, env, body, email, plan, config, attempt }) {
  const paid = () => findActivePaidAccess(env, email, config.feature, undefined, { membershipsOnly: true });
  const activeAccess = await paid();
  if (activeAccess) {
    const suffix = activeAccess.expiresAt
      ? ` until ${activeAccess.expiresAt}`
      : '';
    return errorResponse(
      `This email already has active Seed Pro access${suffix}. Use Check subscription instead of starting another PayPal subscription.`,
      409,
      activeAccess
    );
  }

  const { results } = await openSubscriptions(env, email, config.feature);
  let resume;
  for (const row of results) {
    const live = await reconcile(env, row);
    if (['EXPIRED', 'CANCELLED', 'NOT_FOUND'].includes(live.status)) continue;
    if (live.status === 'APPROVAL_PENDING' && row.plan === plan) {
      const approvalUrl = live.links?.find(link => link.rel === 'approve')?.href;
      if (approvalUrl) {
        resume = { approvalUrl, subscriptionId: live.id };
        continue;
      }
    }
    return errorResponse('A PayPal subscription already exists. Use Check subscription or contact support.', 409);
  }
  if (results.length && await paid()) return errorResponse('This email already has paid access.', 409);
  if (resume) return jsonResponse(resume);

  const planIdKey = `PAYPAL_PLAN_${config.feature.toUpperCase()}_${config.period.toUpperCase()}`;
  const planId = env[planIdKey];
  if (!planId) {
    return errorResponse('Missing PayPal plan id');
  }

  const { checkoutSource, checkoutSourceMeta } = getCheckoutContext(body);
  const { returnUrl, cancelUrl } = getReturnUrls(request, plan, body.returnPath);
  const token = await getPaypalAccessToken(env);
  // Never submit after losing the lease during slow lookups.
  const renewed = await env.DB.prepare(`UPDATE paypal_checkout_locks SET lease_until=unixepoch()+120
    WHERE email=? AND feature_key=? AND owner=? AND lease_until>unixepoch()`)
    .bind(email, config.feature, attempt.owner).run();
  if (!renewed.meta.changes) return errorResponse('Checkout timed out. Please retry.', 409);
  attempt.uncertain = true;
  const res = await fetch(`${paypalApiBase(env)}/v1/billing/subscriptions`, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      'PayPal-Request-Id': attempt.requestId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      plan_id: planId,
      custom_id: email,
      subscriber: {
        email_address: email
      },
      application_context: {
        brand_name: 'Balatro Seed Analyzer',
        return_url: returnUrl,
        cancel_url: cancelUrl
      }
    })
  });
  const data = await res.json();
  if (!res.ok) {
    if ([400,401,403,422].includes(res.status)) attempt.uncertain = false;
    return errorResponse('PayPal subscription failed', 502);
  }

  const approvalUrl = data.links?.find((link) => link.rel === 'approve')?.href;
  if (!data.id || !approvalUrl) {
    return errorResponse('Missing PayPal approval link', 502);
  }

  const now = nowIso();
  await env.DB.prepare(
    'INSERT INTO subscriptions (email, feature_key, plan, provider, subscription_id, status, created_at, updated_at, checkout_source, checkout_source_meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(provider,subscription_id) DO NOTHING'
  ).bind(
    email,
    config.feature,
    plan,
    'paypal',
    data.id,
    data.status || 'CREATED',
    now,
    now,
    checkoutSource,
    checkoutSourceMeta
  ).run();

  attempt.uncertain = false;
  return jsonResponse({ approvalUrl, subscriptionId: data.id });
}
