import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost as create } from '../functions/api/paypal/create-subscription.js';
import { onRequestPost as webhook } from '../functions/api/paypal/webhook.js';
import { onRequestPost as activate } from '../functions/api/paypal/subscription-activate.js';
import { onRequestGet as check } from '../functions/api/subscription.js';

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  for (const file of ['membership-d1','membership-d1-add-idempotency','paypal-checkout']) {
    db.exec(readFileSync('docs/' + file + '.sql','utf8'));
  }
  const env = {
    PAYPAL_PLAN_SEED_MONTHLY:'m', PAYPAL_PLAN_SEED_YEARLY:'y', PAYPAL_WEBHOOK_ID:'mock',
    PAYPAL_CLIENT_ID:'mock', PAYPAL_CLIENT_SECRET:'mock',
    DB: {
      prepare:sql=>({bind:(...args)=>{
        const stmt = db.prepare(sql);
        return {
          run:()=>({meta:stmt.run(...args)}),
          first:()=>stmt.get(...args),
          all:()=>({results:stmt.all(...args)})
        };
      }}),
      batch:statements=>statements.map(stmt=>stmt.run())
    }
  };
  const now = new Date(Date.now()-10000).toISOString();
  const next = new Date(Date.now()+86400000*31).toISOString();
  const live = {id:'I-TEST',status:'ACTIVE',billing_info:{last_payment:{time:now},next_billing_time:next}};
  const tx = {id:'sale1',time:now,status:'COMPLETED',amount_with_breakdown:{gross_amount:{value:'5.00',currency_code:'USD'}}};
  const keys = [];
  const previous = global.fetch;
  t.after(()=>{global.fetch=previous;db.close();});
  global.fetch = async (url,opts)=>{
    if (url.endsWith('/token')) return Response.json({access_token:'mock'});
    if (url.endsWith('/verify-webhook-signature')) return Response.json({verification_status:'SUCCESS'});
    if (url.includes('/transactions?')) return Response.json({transactions:[tx]});
    if (url.endsWith('/I-TEST')) return Response.json(live);
    assert.ok(url.endsWith('/subscriptions'));
    keys.push(opts.headers['PayPal-Request-Id']);
    return Response.json({id:live.id,status:'APPROVAL_PENDING',links:[{rel:'approve',href:'https://example.org/pay'}]});
  };
  const seed = ()=>db.exec(`INSERT INTO subscriptions
    (email,feature_key,plan,provider,subscription_id,status,created_at,updated_at,next_billing_at)
    VALUES ('test@example.org','seed','seed-monthly','paypal','I-TEST','ACTIVE','2020-01-01','2020-01-01','2020-02-01')`);
  const post=(handler,body,headers={})=>handler({env,request:new Request('https://example.org/',{method:'POST',body:JSON.stringify(body),headers})});
  const start=(plan='seed-monthly')=>post(create,{email:' Test@Example.org ',plan});
  const notify=()=>post(webhook,{event_type:'PAYMENT.SALE.COMPLETED',resource:{id:tx.id,billing_agreement_id:live.id}},
    Object.fromEntries(['transmission-id','transmission-time','cert-url','auth-algo','transmission-sig'].map(h=>['paypal-'+h,'mock'])));
  const access=async()=> (await check({env,request:new Request('https://example.org/?email=test@example.org&feature=seed')})).json();
  return {db,live,tx,keys,seed,start,notify,access,activate:()=>post(activate,{subscriptionId:live.id})};
}

test('competing monthly and yearly requests only create one agreement, retry resumes',async t=>{
  const f=fixture(t);
  const responses=await Promise.all([f.start(),f.start('seed-yearly'),f.start()]);
  assert.deepEqual(responses.map(r=>r.status),[200,409,409]);
  f.live.status='APPROVAL_PENDING';
  f.live.links=[{rel:'approve',href:'https://example.org/pay'}];
  delete f.live.billing_info;
  assert.equal((await f.start()).status,200);
  assert.equal((await f.start('seed-yearly')).status,409);
  assert.equal(f.keys.length,1);
  assert.ok(f.keys[0]);
});

test('stale access is repaired before checkout even across plans',async t=>{
  const f=fixture(t); f.seed();
  assert.equal((await f.start('seed-yearly')).status,409);
  assert.equal(f.keys.length,0);
  assert.equal((await f.access()).expiresAt,f.live.billing_info.next_billing_time);
});

test('pending eCheck blocks checkout without unlocking, cleared webhook and return are idempotent',async t=>{
  const f=fixture(t); f.seed(); f.tx.status='PENDING';
  assert.equal((await f.start()).status,409);
  assert.equal((await f.access()).active,false);
  assert.equal((await (await f.activate()).json()).active,false);
  f.tx.status='COMPLETED';
  assert.equal((await f.notify()).status,200);
  assert.equal((await f.notify()).status,200);
  assert.equal((await (await f.activate()).json()).active,true);
  assert.equal(f.db.prepare('SELECT count(*) n FROM memberships').get().n,1);
});
test('provider lookup failures do not create a subscription',async t=>{
  const f=fixture(t); f.seed(); f.live.id='mismatch';
  assert.equal((await f.start()).status,503);
  assert.equal(f.keys.length,0);
});
test('cancelled subscription with remaining paid time blocks a new charge',async t=>{
  const f=fixture(t); f.seed(); f.live.status='CANCELLED';
  delete f.live.billing_info.next_billing_time;
  assert.equal((await f.start()).status,409);
  assert.equal(f.keys.length,0);
});

test('ambiguous creation retains PayPal request ID until same-plan recovery',async t=>{
  const f=fixture(t);
  const normal=global.fetch;
  global.fetch=async (...args)=>{
    const response=await normal(...args);
    if (args[0].endsWith('/subscriptions')) throw new Error('simulated timeout');
    return response;
  };
  assert.equal((await f.start()).status,503);
  assert.equal((await f.start()).status,409);
  f.db.exec('UPDATE paypal_checkout_locks SET lease_until=unixepoch()-1');
  global.fetch=normal;
  assert.equal((await f.start('seed-yearly')).status,409);
  assert.equal((await f.start()).status,200);
  assert.equal(f.keys.length,2);
  assert.equal(f.keys[0],f.keys[1]);
});
