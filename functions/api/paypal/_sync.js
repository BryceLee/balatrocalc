import {
  getPaypalAccessToken, paypalApiBase, extractPaypalPayerProfile,
  planConfig, normalizeEmail, nowIso, addDaysIso, buildPaypalSubscriptionPeriodTxnId
} from '../_utils.js';

const pending = new Set(['CREATED', 'APPROVAL_PENDING']);
export const openSubscriptions = (env, email, feature) => env.DB.prepare(
  `SELECT * FROM subscriptions WHERE email=? AND feature_key=? AND provider='paypal'
   AND status NOT IN ('CANCELLED','EXPIRED','NOT_FOUND')
   ORDER BY (status='ACTIVE') DESC, created_at DESC`
).bind(email, feature).all();

export async function lookup(env, row, token) {
  const url = paypalApiBase(env) + '/v1/billing/subscriptions/' + encodeURIComponent(row.subscription_id);
  const headers = { Authorization: 'Bearer ' + token };
  const res = await fetch(url, { headers });
  const live = await res.json();
  if (res.status === 404 && live.name === 'RESOURCE_NOT_FOUND' && pending.has(row.status)
      && Date.now() - Date.parse(row.created_at) > 86400000) {
    return { id: row.subscription_id, status: 'NOT_FOUND' };
  }
  if (!res.ok || live.id !== row.subscription_id || !live.status ||
      (live.custom_id && normalizeEmail(live.custom_id) !== row.email)) {
    throw new Error('Could not verify PayPal subscription');
  }
  return live;
}

// PayPal last_payment can describe an uncleared eCheck. Only settled transactions
// grant access. The next billing date is stored independently of paid access.
export function syncStatements(db, row, live, transactions) {
  const config = planConfig(row.plan);
  const payer = extractPaypalPayerProfile(live);
  const info = live.billing_info || {};
  const next = info.next_billing_time || null;
  const settled = transactions.filter(t => t.status === 'COMPLETED')
    .sort((a,b) => Date.parse(b.time) - Date.parse(a.time));
  const statements = [];
  let last = row.last_payment_at;
  for (const tx of settled) {
    const gross = tx.amount_with_breakdown?.gross_amount;
    if (!tx.id || gross?.currency_code !== 'USD' || !(Number(gross.value) > 0)) {
      throw new Error('Invalid PayPal payment');
    }
    const paid = new Date(tx.time).toISOString().replace('.000Z', 'Z');
    if (!last || Date.parse(paid) > Date.parse(last)) last = paid;
    const current = Math.abs(Date.parse(paid) - Date.parse(info.last_payment?.time)) < 60000;
    const expires = current && Date.parse(next) > Date.parse(paid)
      ? new Date(next).toISOString() : addDaysIso(config.days, paid);
    const key = buildPaypalSubscriptionPeriodTxnId(row.subscription_id, paid);
    // Historical activation rows used a subscription ID or paypal_sync key.
    statements.push(db.prepare(`INSERT INTO memberships
      (email,feature_key,plan,amount,currency,provider,txn_id,status,created_at,expires_at,
       checkout_source,checkout_source_meta,payer_email,payer_name,payer_id)
      SELECT email,feature_key,plan,?,'USD','paypal',?,'paid',?,?,checkout_source,checkout_source_meta,
        COALESCE(?,payer_email),COALESCE(?,payer_name),COALESCE(?,payer_id)
      FROM subscriptions s WHERE s.id=? AND NOT EXISTS (
        SELECT 1 FROM memberships m WHERE m.provider='paypal' AND
        (m.txn_id IN (?,?) OR ((m.txn_id=s.subscription_id OR instr(m.txn_id,s.subscription_id)>0)
          AND abs(unixepoch(m.created_at)-unixepoch(?)) < 600))
      )`).bind(Number(gross.value), key, paid, expires, payer.payerEmail, payer.payerName,
        payer.payerId, row.id, key, tx.id, paid));
  }
  statements.push(db.prepare(`UPDATE subscriptions SET status=?,updated_at=?,last_payment_at=?,
    next_billing_at=?,payer_email=COALESCE(?,payer_email),payer_name=COALESCE(?,payer_name),
    payer_id=COALESCE(?,payer_id) WHERE id=? AND updated_at=?`).bind(
    live.status, nowIso(), last || null, next, payer.payerEmail, payer.payerName, payer.payerId,
    row.id, row.updated_at));
  return statements;
}

export async function reconcile(env, row, eventId = null) {
  const token = await getPaypalAccessToken(env);
  const live = await lookup(env, row, token);
  let transactions = [];
  if (eventId || live.billing_info?.last_payment || live.status === 'ACTIVE') {
    const end = new Date();
    const start = new Date(Math.max(Date.parse(row.created_at)-60000,
      eventId ? 0 : (Date.parse(row.last_payment_at) || 0)-86400000));
    const params = new URLSearchParams({start_time:start.toISOString(),end_time:end.toISOString()});
    const res = await fetch(paypalApiBase(env) + '/v1/billing/subscriptions/' +
      encodeURIComponent(row.subscription_id) + '/transactions?' + params,
      {headers:{Authorization:'Bearer ' + token}});
    const data = await res.json();
    if (!res.ok || !Array.isArray(data.transactions)) throw new Error('PayPal history unavailable');
    transactions = data.transactions;
    if (eventId && !transactions.some(t => t.id === eventId && t.status === 'COMPLETED')) {
      throw new Error('Payment not yet visible in PayPal history');
    }
  }
  const results = await env.DB.batch(syncStatements(env.DB, row, live, transactions));
  if (!results.at(-1).meta.changes) throw new Error('Subscription changed during reconciliation');
  return live;
}
