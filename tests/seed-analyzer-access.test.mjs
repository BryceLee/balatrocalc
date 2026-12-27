import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..');
const accessScript = fs.readFileSync(path.join(root, 'seed-analyzer-access.js'), 'utf8');
const seedPage = fs.readFileSync(path.join(root, 'balatro-seeds.html'), 'utf8');

new vm.Script(accessScript, { filename: 'seed-analyzer-access.js' });

const expectedSources = [
  'seed-generator',
  'popular-seeds',
  'recommended-seeds',
  'featured-joker',
  'seed-spotlight',
  'community-seed-library',
  'seed-list'
];

for (const source of expectedSources) {
  assert.match(
    accessScript,
    new RegExp(`['"]${source}['"]`),
    `${source} should participate in seed-page redirect quota handling`
  );
}

assert.match(accessScript, /SEED_PAGE_ANALYSIS_SOURCES\.has\(source\) && Boolean\(sourceToken\)/);
assert.doesNotMatch(accessScript, /source === ['"]seed-generator['"]/);
assert.match(accessScript, /skipProgrammaticAnalyzeCountUntil = Date\.now\(\) \+ 5000/);
assert.match(seedPage, /function analyzeSeedFromGenerator\(\) \{[\s\S]*?analyzeSeed\(seed, 'seed-generator'\);/);

for (const source of expectedSources.filter((value) => value !== 'seed-list')) {
  assert.match(
    seedPage,
    new RegExp(`['"]${source}['"]`),
    `seed page should emit the ${source} analysis source`
  );
}

// Free quota: 3 to start, then 1 per UTC day.
assert.match(accessScript, /const FREE_INITIAL_RUNS = 3;/);
assert.match(accessScript, /const FREE_DAILY_RUNS = 1;/);
assert.doesNotMatch(accessScript, /FREE_DAILY_LIMIT|FREE_TOTAL_LIMIT/);

// Funnel tracking: plan_selected only on real clicks, pay_clicked before email validation.
assert.match(accessScript, /input\.checked && event\.isTrusted/);
assert.match(accessScript, /track\('pay_clicked'[\s\S]*?if \(!validateEmail\(email\)\)/);
const eventsApi = fs.readFileSync(path.join(root, 'functions/api/events.js'), 'utf8');
assert.match(eventsApi, /'pay_clicked'/);

// Prices: charge amounts and every paywall must agree.
const utilsSrc = fs.readFileSync(path.join(root, 'functions/api/_utils.js'), 'utf8');
assert.match(utilsSrc, /yearly: \{ amount: 49, days: 365 \}/);
assert.match(utilsSrc, /lifetime: \{ amount: 100, days: null \}/);
const paywallPages = ['balatro-seed-analyzer.html', 'balatro-seeds.html',
  ...fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'balatro-seeds.html'))).map((d) => `${d}/balatro-seeds.html`)];
for (const page of paywallPages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.match(html, />\$49 \/ 365 days</, `${page} yearly price`);
  assert.match(html, />\$100 one-time</, `${page} lifetime price`);
  assert.doesNotMatch(html, /Limited-time offer|\$39|\$88/, `${page} has no leftover sale copy`);
  assert.match(html, /data-member-renew/, `${page} renew entry hidden for lifetime members`);
}

// The retired placement must not be restored. Historical purchases remain valid.
assert.match(utilsSrc, /noads: \{\s*lifetime: \{ amount: 3, days: null \}/);
const adSlot = fs.readFileSync(path.join(root, 'ad-slot.js'), 'utf8');
const oldFrame = fs.readFileSync(path.join(root, 'adsterra-300x250.html'), 'utf8');
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
assert.doesNotMatch(homepage, /sideAdSlot|adsterra-300x250/);
assert.doesNotMatch(styles, /sideAdSlot|removeAdsModal__pay/);
assert.doesNotMatch(adSlot, /AD_FRAME_SRC|create-order|ad_exposure|ad_viewed|HOLDOUT_SHARE|<iframe|createElement\(['"]iframe/);
assert.doesNotMatch(oldFrame, /<script|<iframe|\bsrc\s*=/);
assert.match(adSlot, /NOADS_PLAN = 'noads-lifetime'/);
assert.match(adSlot, /api\/paypal\/capture/);
assert.match(adSlot, /feature=noads/);
assert.match(eventsApi, /'remove_ads_clicked'/);
assert.match(eventsApi, /'ad_exposure'/);
assert.match(eventsApi, /'ad_viewed'/);

const middlewareSrc = fs.readFileSync(path.join(root, 'functions/_middleware.js'), 'utf8');
assert.doesNotMatch(middlewareSrc, /bcCountry|countryTag/);
assert.match(middlewareSrc, /bc-analytics\.js/);
assert.match(middlewareSrc, /path\.startsWith\('\/adsterra-'\)/);
console.log('seed analyzer access checks passed');

test('PVUV only gets allowed properties and consumes one result per allowed analysis', () => {
  const events = [];
  const window = { bcPvuv: (...args) => events.push(args) };
  const helpers = accessScript.slice(accessScript.indexOf('  let pendingAnalysis'), accessScript.indexOf('  function track(eventName'));
  const listener = accessScript.slice(accessScript.indexOf("    window.addEventListener('bc:seed-result'"), accessScript.indexOf('    consumeSeedPageRedirect();'));
  window.addEventListener = (_, fn) => { window.result = fn; };
  const track = vm.runInNewContext(helpers + listener + 'trackPvuv', { window, getPaidInfo: () => ({active:false}) });
  window.result();
  track('seed_analyze_started', {source:'analyzer_button'});
  track('seed_analyze_allowed_free', {});
  window.result();
  window.result();
  track('paywall_viewed', {trigger:'unknown'});
  track('pay_clicked', {plan:'seed-monthly', email:'private@example.test'});
  track('checkout_create_failed', {reason:'private error', plan:'unknown'});
  track('payment_success', {plan:'seed-lifetime', token:'private'});
  assert.deepEqual(JSON.parse(JSON.stringify(events)), [
    ['seed_analyze_started', {source:'button'}],
    ['seed_analyze_allowed', {access:'free'}],
    ['seed_result_ready', {access:'free'}],
    ['seed_pay_clicked', {plan:'seed-monthly'}],
    ['seed_checkout_failed', {}],
    ['seed_payment_success', {plan:'seed-lifetime'}]
  ]);
});
