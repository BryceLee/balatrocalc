import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

async function loadPayPal() {
  const requests = [], dbWrites = [];
  let membership = null;
  const order = { email: 'buyer@example.test', plan: 'noads-lifetime', feature_key: 'noads' };
  const context = vm.createContext({
    Response, URL, btoa,
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (url.endsWith('/v1/oauth2/token')) return Response.json({ access_token: 'mock-access-token' });
      if (url.endsWith('/capture')) {
        return Response.json({ status: 'COMPLETED', purchase_units: [{
          custom_id: order.email, payments: { captures: [{
            status: 'COMPLETED', amount: { value: '3.00', currency_code: 'USD' }
          }] }
        }] });
      }
      return Response.json({ id: 'mock-order', status: 'CREATED', links: [{ rel: 'approve', href: 'https://example.test/approval' }] });
    }
  });
  const env = {
    PAYPAL_CLIENT_ID: 'mock', PAYPAL_CLIENT_SECRET: 'mock',
    DB: { prepare(sql) { return { bind(...args) { return {
      first: async () => sql.startsWith('SELECT email, plan, feature_key') ? order : membership,
      run: async () => { dbWrites.push({ sql, args }); return { success: true }; }
    }; } }; } }
  };
  const utils = new vm.SourceTextModule(source('functions/api/_utils.js'), { context });
  await utils.link(() => { throw new Error('unexpected import'); });
  await utils.evaluate();
  const create = new vm.SourceTextModule(source('functions/api/paypal/create-order.js'), { context });
  await create.link(() => utils); await create.evaluate();
  const capture = new vm.SourceTextModule(source('functions/api/paypal/capture.js'), { context });
  await capture.link(() => utils); await capture.evaluate();
  const request = (data) => new Request('https://balatrocalc.test/api/paypal', { method: 'POST', body: JSON.stringify(data) });
  return {
    create: (plan) => create.namespace.onRequestPost({ request: request({ email: order.email, plan }), env }),
    capture: () => capture.namespace.onRequestPost({ request: request({ orderId: 'existing-noads' }), env }),
    requests, dbWrites, setMembership: (value) => { membership = value; }
  };
}

test('cached noads checkout is rejected before DB or payment provider calls; Seed Pro continues', async () => {
  const loaded = await loadPayPal();
  const retired = await loaded.create('noads-lifetime');
  assert.equal(retired.status, 410);
  assert.match((await retired.json()).error, /no longer for sale/);
  assert.equal(loaded.requests.length, 0);
  assert.equal(loaded.dbWrites.length, 0);

  const seed = await loaded.create('seed-lifetime');
  assert.equal(seed.status, 200);
  assert.equal(loaded.requests.length, 2);
  const providerBody = JSON.parse(loaded.requests[1].options.body);
  assert.equal(providerBody.purchase_units[0].amount.value, '100');
  assert.equal(providerBody.purchase_units[0].amount.currency_code, 'USD');
  assert.equal(loaded.dbWrites[0].args[3], 'seed-lifetime');
});

test('a pre-existing noads order can still capture at its original $3 and remain idempotent', async () => {
  const loaded = await loadPayPal();
  const captured = await loaded.capture();
  assert.equal(captured.status, 200);
  assert.equal((await captured.json()).plan, 'noads-lifetime');
  const insert = loaded.dbWrites.find(({ sql }) => sql.includes('INSERT OR IGNORE INTO memberships'));
  assert.equal(insert.args[1], 'noads');
  assert.equal(insert.args[3], 3);
  loaded.setMembership({ id: 1 });
  const repeat = await loaded.capture();
  assert.equal((await repeat.json()).active, true);
  assert.equal(loaded.requests.length, 2);
  assert.equal(loaded.dbWrites.filter(({ sql }) => sql.includes('INTO memberships')).length, 1);
});

test('a regular or cached homepage does not render, track, or call checkout', () => {
  const legacySlot = { hidden: false, innerHTML: '<!-- cached -->' };
  for (const query of ['', '?paypal=success&plan=seed-lifetime&token=seed']) {
    vm.runInNewContext(source('ad-slot.js'), {
      URLSearchParams,
      window: { location: { search: query } },
      document: { getElementById: () => legacySlot, createElement() { throw Error('unexpected DOM'); } },
      fetch() { throw Error('unexpected request'); },
    });
    assert.equal(legacySlot.hidden, true);
    assert.equal(legacySlot.innerHTML, '');
  }
});
