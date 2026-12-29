import { jsonResponse, errorResponse, verifyPaypalWebhook, nowIso } from '../_utils.js';
import { reconcile } from './_sync.js';
import { handleAiPaymentRiskEvent } from '../ai/_payment-risk.js';

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  if (!body) {
    console.error('PayPal webhook payload parse failed');
    return errorResponse('Invalid webhook payload');
  }

  const verified = await verifyPaypalWebhook(request, env, body);
  if (!verified) {
    console.error('PayPal webhook signature verification failed', {
      eventType: body?.event_type || 'unknown',
      transmissionId: request.headers.get('paypal-transmission-id') || null
    });
    return errorResponse('Invalid webhook signature', 400);
  }

  const eventType = body.event_type || '';
  const resource = body.resource || {};
  const now = nowIso();

  if (await handleAiPaymentRiskEvent(env, body, now)) {
    return jsonResponse({ ok: true });
  }

  const payment = ['PAYMENT.SALE.COMPLETED', 'PAYMENT.CAPTURE.COMPLETED'].includes(eventType);
  const id = payment
    ? resource.billing_agreement_id || resource.subscription_id || resource.supplementary_data?.related_ids?.subscription_id
    : eventType.startsWith('BILLING.SUBSCRIPTION.') && resource.id;
  if (id) {
    const row = await env.DB.prepare("SELECT * FROM subscriptions WHERE provider='paypal' AND subscription_id=?")
      .bind(id).first();
    if (row) {
      try {
        await reconcile(env, row, payment ? resource.id : null);
      } catch (error) {
        console.error('Subscription reconciliation failed', body.id, error.message);
        return errorResponse('Retry subscription reconciliation', 503);
      }
    } else if (payment) {
      return errorResponse('Subscription not recorded yet', 503);
    }
  }
  return jsonResponse({ ok: true });
}
