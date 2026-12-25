import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const context = {};
context.self = context;
vm.runInNewContext(read('seed-search.js'), context);
const { SeedSearch } = context;
const plain = (value) => JSON.parse(JSON.stringify(value));

test('Jokers match the reference results of the seed analyzer', () => {
  const dir = 'blueprint/___tests___/seedJson';
  let antes = 0;
  let jokers = 0;
  for (const file of fs.readdirSync(new URL(`../${dir}`, import.meta.url))) {
    const { analyzeState, immolateResults } = JSON.parse(read(`${dir}/${file}`));
    const { deck } = analyzeState;
    const seed = analyzeState.seed.trim();
    SeedSearch.useSeed(seed);
    for (let ante = 1; ante <= 4; ante += 1) {
      const result = immolateResults.antes[ante];
      const slots = deck === 'Zodiac Deck' ? 3 : 2;
      const cards = Math.min(result.queue.length, (ante === 1 ? 2 : 3) * slots * 3);
      const mine = [];
      SeedSearch.scanAnte(ante, { deck, rerolls: 2 }, [1, 1, 1, 1], (joker, place, index) => {
        if (place !== 'shop' || index < cards) mine.push(`${place} ${index} ${joker || 'The Soul'}`);
      });
      const theirs = [];
      result.queue.slice(0, cards).forEach((card, index) => { if (card.type === 'Joker') theirs.push(`shop ${index} ${card.name}`); });
      let pack = 0;
      for (const blind of ['smallBlind', 'bigBlind', 'bossBlind']) {
        for (const { cards: contents } of result.blinds[blind]?.packs ?? []) {
          for (const card of contents) {
            if (card.name === 'The Soul') theirs.push(`soul ${pack} The Soul`);
            else if (card.type === 'Joker') theirs.push(`pack ${pack} ${card.name}`);
          }
          pack += 1;
        }
      }
      assert.deepEqual(mine, theirs, `${seed} ${deck} ante ${ante}`);
      antes += 1;
      jokers += mine.length;
    }
  }
  assert.ok(antes >= 30 && jokers > 200, `${antes} antes, ${jokers} Jokers compared`);
});

test('a known seed starts with Blueprint in the first shop', () => {
  const [place] = plain(SeedSearch.check('33CYVH75', { jokers: ['Blueprint'], ante: 1, rerolls: 0, deck: 'Red Deck' }));
  assert.deepEqual([place.ante, place.place, place.card, place.rerolls], [1, 'shop', 1, 0]);
});

test('results can be collected in one run', () => {
  let shared = 0;
  let random = 1;
  const next = () => { random = (random * 16807) % 2147483647; return random / 2147483647; };
  for (let i = 0; i < 60000; i += 1) {
    const found = SeedSearch.check(SeedSearch.randomSeed(next), { jokers: ['Egg', 'Runner'], ante: 1, rerolls: 0, deck: 'Red Deck' });
    if (!found) continue;
    const packs = found.filter((place) => place.place === 'pack');
    if (packs.length === 2 && packs[0].shop === packs[1].shop && packs[0].pack === packs[1].pack && packs[0].pack.startsWith('Mega')) shared += 1;
    for (const place of found) {
      assert.equal(place.rerolls, 0);
      if (place.place === 'shop') assert.ok(place.card <= 4);
    }
    if (packs.length === 2 && packs[0].shop === packs[1].shop && packs[0].earlier === packs[1].earlier) {
      assert.ok(packs[0].pack.startsWith('Mega'), 'two Jokers from one pack need a Mega pack');
    }
  }
  assert.ok(shared > 0, 'Mega packs allow two');
});

test('run-dependent Jokers are never promised', () => {
  for (const name of SeedSearch.CONDITIONAL) assert.ok(SeedSearch.POOLS.flat().includes(name));
  assert.equal(SeedSearch.POOLS.flat().length, 150);
  for (let i = 0; i < 300; i += 1) {
    SeedSearch.useSeed(SeedSearch.randomSeed());
    SeedSearch.scanAnte(1, { deck: 'Red Deck', rerolls: 5 }, [1, 1, 1, 1], (joker) => assert.ok(!SeedSearch.CONDITIONAL.includes(joker)));
  }
});

test('the pages sell and track the Joker search', () => {
  const seeds = read('balatro-seeds.html');
  const analyzer = read('balatro-seed-analyzer.html');
  const access = read('seed-analyzer-access.js');
  assert.match(seeds, /id="seedFinderTool"/);
  assert.equal(seeds.match(/id="seed-finder"/g).length, 1);
  for (const html of [seeds, analyzer]) assert.match(html, /Find any Joker combo with Seed Pro<\/h2>/);
  const [page] = [seeds.match(/seed-search\.js\?v=\w+/)[0]];
  assert.ok(read('seed-search-worker.js').includes(page), 'page and worker load the same version');
  // The limit opens the paywall by itself only through showLimitPaywall (once per visit).
  assert.equal(access.match(/showPaywall\('free_limit_reached'\)/g).length, 1);
  assert.equal(access.match(/showLimitPaywall\(\);/g).length, 2);
  for (const name of ['seed_search_started', 'seed_search_finished']) {
    assert.ok(read('functions/api/events.js').includes(`'${name}'`));
    assert.ok(read('admin/behavior.js').includes(`${name}:`));
  }
});
