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

  const email = normalizeEmail(body.email);
  const plan = body.plan;
  const config = planConfig(plan);
  if (!config) return errorResponse('Invalid plan');
  // The old advertising placement is retired; do not charge users for removing it.
  // Capture and restore of orders created before retirement remain available.
  if (config.feature === 'noads') {
    return errorResponse('This ad-free product is no longer for sale.', 410);
  }
  if (config.period !== 'lifetime') {
    return errorResponse('Plan not supported for one-time order');
  }

  const activeLifetime = await findActivePaidAccess(env, email, config.feature, nowIso(), {
    plans: [plan],
    membershipsOnly: true
  });
  if (activeLifetime) {
    return errorResponse(
      'This email already has lifetime Seed Pro access. Use Check subscription instead of starting another PayPal order.',
      409,
      activeLifetime
    );
  }

  const { checkoutSource, checkoutSourceMeta } = getCheckoutContext(body);
  const { returnUrl, cancelUrl } = getReturnUrls(request, plan, body.returnPath);
  const token = await getPaypalAccessToken(env);
  const res = await fetch(`${paypalApiBase(env)}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          amount: {
            currency_code: 'USD',
            value: String(config.amount)
          },
          custom_id: email
        }
      ],
      application_context: {
        brand_name: 'Balatro Seed Analyzer',
        return_url: returnUrl,
        cancel_url: cancelUrl,
        user_action: 'PAY_NOW'
      }
    })
  });
  const data = await res.json();
  if (!res.ok) {
    return errorResponse('PayPal order failed', 502, { details: data });
  }

  const approvalUrl = data.links?.find((link) => link.rel === 'approve')?.href;
  if (!approvalUrl) {
    return errorResponse('Missing PayPal approval link', 502);
  }

  await env.DB.prepare(
    'INSERT OR IGNORE INTO orders (email, feature_key, order_id, plan, status, created_at, checkout_source, checkout_source_meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    email,
    config.feature,
    data.id,
    plan,
    data.status || 'CREATED',
    nowIso(),
    checkoutSource,
    checkoutSourceMeta
  ).run();

  return jsonResponse({ approvalUrl, orderId: data.id });
}
