import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { referenceScore } from './helpers/balatro-reference.mjs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

const plain = vm.runInNewContext(`${read('balatro-sim.js')}\n;({ Hand, jokerRarity, jokerCosts })`);
const detailed = vm.runInNewContext(`${read('breakdown.js')}\n;({ Hand })`, {
  hands: Array.from({ length: 12 }, (_, i) => ({ name: `hand ${i}` })),
  rankNames: '23456789TJQKA'.split(''),
  suitNames: ['Hearts', 'Clubs', 'Diamonds', 'Spades'],
  uiText: (text) => text, suitText: (suit) => ['Hearts', 'Clubs', 'Diamonds', 'Spades'][suit],
  multc: '', prodc: '', chipc: '', probc: '', endc: ''
});
const engines = { 'balatro-sim.js': plain.Hand, 'breakdown.js': detailed.Hand };

const BEST = 0;
const WORST = 1;
const toNumber = ([mantissa, exponent]) => mantissa * 10 ** exponent;

function build(Hand, board) {
  const hand = new Hand(structuredClone(board));
  hand.compileAll();
  return hand;
}

function score(Hand, board, mode) {
  const hand = build(Hand, board);
  return toNumber(mode === BEST ? hand.simulateBestHand() : hand.simulateWorstHand());
}

// '4H', 'KH/glass', '5D/wild/debuffed'
const ENHANCEMENTS = ['', 'bonus', 'mult', 'wild', 'glass', 'steel', 'stone', 'gold', 'lucky'];
function card(text, index) {
  const [name, ...mods] = text.split('/');
  const enhancement = mods.map(mod => ENHANCEMENTS.indexOf(mod)).find(i => i > 0) || 0;
  const seal = mods.includes('redseal') ? 2 : mods.includes('goldseal') ? 1 : 0;
  return ['23456789TJQKA'.indexOf(name[0]), 'HCDS'.indexOf(name[1]), 0, enhancement, seal, 0, mods.includes('debuffed'), index];
}
const cards = text => text.split(' ').filter(Boolean).map(card);

const J = {
  joker: 0, mad: 4, greedy: 16, hack: 25, steel: 27, blueprint: 30, glass: 31, raisedFist: 28, goldenTicket: 35,
  pareidolia: 36, businessCard: 41, seeingDouble: 44, space: 53, swashbuckler: 59, flowerPot: 60, rideTheBus: 61, smeared: 64, oops: 65,
  fourFingers: 66, hangingChad: 69, idol: 76, roughGem: 79, yorick: 85, bootstraps: 89, blackboard: 102, dna: 105, hiker: 110,
  toDoList: 114, vampire: 122, baron: 126, midas: 130, reservedParking: 136, baseball: 146, bull: 147, trousers: 154
};
function joker(spec, index) {
  const [name, value = 0, extra = {}] = [spec].flat();
  return [J[name], value, 0, Boolean(extra.debuffed), extra.sell ?? 1, index];
}

function board({ play = '', held = '', jokers = [], ...rest }) {
  return {
    cards: cards(play),
    cardsInHand: cards(held),
    jokers: jokers.map(joker),
    hands: Array.from({ length: 12 }, () => [1, 0, 0, 0]),
    rarity: plain.jokerRarity,
    ...rest
  };
}

// expected scores worked out by hand from the game's rules
const examples = [
  ['The Flint rounds halves up and keeps at least 1 Mult', { play: 'AH', TheFlint: true }, 14],
  ['Hanging Chad retriggers the first scoring card, not the first played', { play: '4H 7H', jokers: ['hangingChad'] }, 26],
  ['Hanging Chad is spent on a debuffed first scoring card', { play: 'QD/debuffed QH', jokers: ['hangingChad'] }, 40],
  ['Vampire leaves the Glass Joker multiplier alone', { play: 'KH', jokers: [['glass', 8], 'vampire'] }, 105],
  ['Vampire leaves the Steel Joker multiplier alone', { play: 'KH', jokers: [['steel', 5], 'vampire'] }, 30],
  ['Vampire counts Stone Cards, which then score by rank', { play: '6H/stone', jokers: [['vampire', 0]] }, 12.1],
  ['Vampire ignores debuffed cards', { play: '6H/mult/debuffed', jokers: ['vampire'] }, 5],
  ['Vampire turns a Wild Card back into its own suit', { play: 'QH/wild', jokers: ['greedy', 'vampire'] }, 16.5],
  ['Blueprint copies Vampire including this hand', { play: '9H/gold', jokers: ['blueprint', ['vampire', 2]] }, 14 * 1.69],
  ['Midas Mask replaces the enhancement before scoring', { play: 'KH/glass', jokers: ['midas'] }, 15],
  ['Midas Mask does not feed a Vampire to its left', { play: 'JH', jokers: ['vampire', 'midas'] }, 15],
  ['Midas Mask feeds a Vampire to its right', { play: 'JH', jokers: ['midas', 'vampire'] }, 16.5],
  ['a new Yorick is X1, not X0', { play: 'KH', jokers: ['yorick'] }, 15],
  ['Mad Joker needs a real Two Pair', { play: '7H 7S 7C 7D', jokers: ['mad'] }, 88 * 7],
  ['Spare Trousers needs a real Two Pair', { play: '7H 7S 7C 7D', jokers: ['trousers'] }, 88 * 7],
  ['Four Fingers straights score duplicate ranks', { play: 'KS QH KH JH AC', jokers: ['fourFingers'] }, 81 * 4],
  ['four Wild Cards are already a Spade flush for Four Fingers', { play: '2H/wild 4H/wild 6H/wild 8H/wild TH', jokers: ['fourFingers'] }, 55 * 4],
  ['Ride the Bus checks for faces before Vampire strips a Stone Card', { play: 'QH/stone', jokers: [['rideTheBus', 6], 'vampire'] }, 15 * 8 * 1.1],
  ['Hack ignores Stone Cards', { play: '5H/stone', jokers: ['hack'] }, 55],
  ['Hiker chips count on retriggered Stone Cards', { play: '7H/stone/redseal', jokers: ['hiker'] }, 110],
  ['a debuffed Wild Card has only its own suit', { play: '3H 6H 5H 4H 5D/wild/debuffed' }, 30],
  ['The Idol accepts Wild Cards', { play: '3C/wild', jokers: [['idol', 4]] }, 16],
  ['The Idol works with Smeared Joker', { play: '3D', jokers: [['idol', 4], 'smeared'] }, 16],
  ['Seeing Double works with Smeared Joker', { play: 'TC', jokers: ['seeingDouble', 'smeared'] }, 30],
  ['Flower Pot works with Smeared Joker', { play: '9H 6H 9C 6C', jokers: ['flowerPot', 'smeared'] }, 50 * 6],
  ['Blackboard sees the real suit of a debuffed Wild Card', { play: '2C', held: 'QH/wild/debuffed', jokers: ['blackboard'] }, 7],
  ['Baseball Card counts debuffed Uncommon Jokers', { play: 'KH', jokers: ['baseball', ['hack', 0, { debuffed: true }]] }, 22.5],
  ['Raised Fist sees the card DNA adds', { play: '8H', jokers: ['raisedFist', 'dna'] }, 13 * 17],
  ['Space Joker is not guaranteed', { play: 'KH', jokers: ['space'] }, 15],
  ['Space Joker is guaranteed with two Oops! All 6s', { play: 'KH', jokers: ['space', 'oops', 'oops'] }, 50],
  ['Bull counts a Gold Seal', { play: '5H/goldseal', jokers: ['bull'] }, 16],
  ['Bull counts Golden Ticket', { play: '5H/gold', jokers: ['goldenTicket', 'bull'] }, 18],
  ['Bull counts Rough Gem', { play: '5D', jokers: ['roughGem', 'bull'] }, 12],
  ['Bull counts To Do List', { play: '5D', jokers: [['toDoList', 0], 'bull'] }, 18],
  ['Bootstraps counts money earned this hand', { play: '5D', jokers: [['toDoList', 0], 'roughGem', ['bootstraps', 1]] }, 10 * 5],
  ['Bootstraps needs a full $5', { play: '5H/goldseal', jokers: [['bootstraps', 1]] }, 10 * 3],
  ['Bootstraps takes the exact amount from Bull', { play: '5H/goldseal', jokers: [['bootstraps', 1], ['bull', 7]] }, 30 * 5],
  ['Bootstraps in debt gives nothing', { play: '5H', jokers: [['bootstraps', -2]] }, 10]
];

for(const [file, Hand] of Object.entries(engines)) {
  test(`${file}: known boards`, () => {
    for(const [name, setup, expected] of examples) {
      const state = board(setup);
      const actual = score(Hand, state, WORST);
      assert.ok(Math.abs(actual - expected) < 1e-6, `${name}: expected ${expected}, got ${actual}`);
      assert.ok(Math.abs(referenceScore(state, WORST).score - expected) < 1e-6, `reference: ${name}`);
    }
    assert.equal(Math.round(score(Hand, board({ play: 'KH', jokers: ['space'] }), BEST)), 50);
  });
}

function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const jokerIds = plain.jokerRarity.map((rarity, id) => rarity ? id : -1).filter(id => id >= 0);
function randomBoard(rnd) {
  const int = n => Math.floor(rnd() * n);
  const base = int(10);
  // ranks and suits are clustered so that real poker hands are common
  const card = (_, index) => [
    rnd() < 0.6 ? Math.min(12, base + int(4)) : int(13),
    rnd() < 0.5 ? 0 : int(4),
    rnd() < 0.2 ? 1 + int(3) : 0,
    rnd() < 0.4 ? 1 + int(8) : 0,
    rnd() < 0.25 ? 1 + int(2) : 0,
    rnd() < 0.1 ? 5 * int(4) : 0,
    rnd() < 0.08,
    index
  ];
  return {
    cards: Array.from({ length: 1 + int(5) }, card),
    cardsInHand: Array.from({ length: int(5) }, card),
    jokers: Array.from({ length: int(7) }, (_, index) => [
      // half of them from the jokers above, whose interactions are the easy ones to break
      rnd() < 0.5 ? jokerIds[int(jokerIds.length)] : Object.values(J)[int(Object.keys(J).length)],
      int(9), rnd() < 0.15 ? 1 + int(3) : 0, rnd() < 0.05, 1 + int(9), index
    ]),
    hands: Array.from({ length: 12 }, () => [1 + int(3), int(3), int(4), int(2)]),
    TheFlint: rnd() < 0.1,
    PlasmaDeck: rnd() < 0.1,
    Observatory: rnd() < 0.1,
    rarity: plain.jokerRarity
  };
}

const BOARDS = Number(process.env.SCORE_BOARDS) || 20000;
const SEED = Number(process.env.SCORE_SEED) || 1;
for(const [file, Hand] of Object.entries(engines)) {
  test(`${file}: ${BOARDS} random boards match the game's scoring`, () => {
    const rnd = random(SEED);
    for(let i = 0; i < BOARDS; i++) {
      const state = randomBoard(rnd);
      for(const mode of [BEST, WORST]) {
        const expected = referenceScore(state, mode).score;
        const actual = score(Hand, state, mode);
        assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
          `board ${i}, mode ${mode}: expected ${expected}, got ${actual}\n${JSON.stringify(state)}`);
      }
    }
  });
}

test('random hands stay between the worst and best score', () => {
  const rnd = random(7);
  for(let i = 0; i < 3000; i++) {
    const state = randomBoard(rnd);
    const low = score(plain.Hand, state, WORST);
    const high = score(plain.Hand, state, BEST);
    const hand = build(plain.Hand, state);
    for(let k = 0; k < 5; k++) {
      const value = toNumber(hand.simulateRandomHand());
      assert.ok(value >= low * (1 - 1e-9) && value <= high * (1 + 1e-9), JSON.stringify(state));
    }
  }
});

function runWorker(state, message) {
  let result;
  const context = vm.createContext({ postMessage: data => { result = data; }, setTimeout });
  context.self = context;
  context.importScripts = file => vm.runInContext(read(file), context);
  vm.runInContext(read('worker.js'), context);
  context.self.onmessage({ data: ['start', state] });
  context.self.onmessage({ data: message });
  return result;
}

test('worker: DNA adds exactly one copy, however the hand is optimized', () => {
  const { cards, jokers, hands } = board({ play: 'KH', jokers: ['dna', 'baron'] });
  for(const optimizeCards of [true, false]) {
    for(const message of [['dontOptimizeJokers'], ['optimizeJokers', 0, 2]]) {
      const result = runWorker({ taskID: 1, workerID: 0, minimize: false, optimizeMode: 0, bestHand: [0], cards, jokers, hands, optimizeCards }, message);
      assert.equal(toNumber(result[5]), 22.5, `optimizeCards ${optimizeCards}, ${message[0]}`);
      assert.equal(result[4].length, 0, 'the copy is not one of the cards on the board');
    }
  }
});

const sellFormula = read('main.js').match(/function defaultSellValue[\s\S]*?\n}\n/)[0];

test('share links keep gold cards, seals and sell values', () => {
  const blank = names => Object.fromEntries(names.map(name => [name, false]));
  const editions = ['foil', 'holographic', 'polychrome', 'disabled'];
  const others = ['stone', 'increment', 'mult', 'wild', 'chance', 'glass', 'steel', 'gold', 'double', 'goldSeal'];
  const open = search => {
    const context = vm.createContext({
      URL, URLSearchParams, atob, btoa,
      window: { location: { href: `https://example.com/${search}`, search } },
      history: { replaceState: (a, b, url) => { context.link = url; } },
      modifiers: blank([...editions, ...others]), jmodifiers: blank(editions), jokerValue: 0,
      playfieldCards: {}, playfieldJokers: {}, bestHand: [], bestJokers: [], hands: [],
      optimizeJokers: false, optimizeCards: false, theFlint: false, plasmaDeck: false, observatory: false,
      jokerPrice: [[5]], setModifierString() {}, redrawPlayfield() {}
    });
    vm.runInContext(`${sellFormula}
      function addCard(i, j) {
        const id = 'c' + Object.keys(playfieldCards).length;
        playfieldCards[id] = { type: [(i + 3) % 4, j], modifiers: { ...modifiers } };
      }
      function addJoker(i, j, sell = false) {
        const id = 'j' + Object.keys(playfieldJokers).length;
        playfieldJokers[id] = { type: [i, j], modifiers: { ...jmodifiers }, value: jokerValue, sell: sell !== false ? sell : defaultSellValue([i, j], jmodifiers) };
        bestJokers.push(id);
      }
      ${read('hand-url.js')}`, context);
    return context;
  };
  const summary = context => JSON.stringify([
    context.bestHand.map(id => context.playfieldCards[id]),
    Object.keys(context.playfieldCards).filter(id => !context.bestHand.includes(id)).map(id => context.playfieldCards[id]),
    context.playfieldJokers
  ]);

  const page = open('');
  const add = (...names) => {
    for(const name of names) page.modifiers[name] = true;
    page.addCard(0, 11);
    for(const name of names) page.modifiers[name] = false;
  };
  add();
  add('gold');
  add('goldSeal', 'glass');
  add('gold', 'goldSeal', 'foil');
  add('double', 'steel');
  page.bestHand.push('c2', 'c1');
  page.jmodifiers.polychrome = true;
  page.addJoker(0, 0);
  page.addJoker(0, 0, 3);
  page.compileHand();
  assert.match(page.link, /[?&]g=/);
  const reopened = open(page.link);
  assert.equal(summary(reopened), summary(page));
  assert.ok(!Object.values(reopened.modifiers).includes(true), 'nothing stays selected after loading');

  // without gold the link is what it always was, and a leftover "g" goes away
  for(const card of Object.values(reopened.playfieldCards)) card.modifiers.gold = card.modifiers.goldSeal = false;
  reopened.compileHand();
  assert.doesNotMatch(reopened.link, /[?&]g=/);
});

test('adding a ninth card only turns Joker optimization off', () => {
  const source = read('main.js').match(/  if \(Object\.keys\(playfieldCards\)\.length >= 9[\s\S]*?\n  }\n/)[0];
  const run = (optimizeJokers, optimizeCards) => {
    const context = vm.createContext({ playfieldCards: {}, optimizeJokers, optimizeCards });
    vm.runInContext('function toggleJoker() { optimizeJokers = !optimizeJokers; } function toggleCard() { optimizeCards = !optimizeCards; }', context);
    for(let i = 0; i < 12; i++) {
      context.playfieldCards[i] = {};
      vm.runInContext(source, context);
    }
    return [context.optimizeJokers, context.optimizeCards];
  };
  assert.deepEqual(run(true, true), [false, true]);
  assert.deepEqual(run(true, false), [true, false]);
  assert.deepEqual(run(false, true), [false, true]);
  assert.deepEqual(run(false, false), [false, false]);
});

test('joker sell values follow the edition prices of the game', () => {
  // the main.js files in the language folders are older copies with the formula inline
  const formulas = [sellFormula, ...['cn', 'de', 'es', 'fr', 'ja', 'ko', 'ru'].map(lang => {
    const inline = read(`${lang}/main.js`).match(/sell: sell !== false \? sell : (.+),\n/)[1];
    return `function defaultSellValue([i, j], jmodifiers) { return ${inline}; }`;
  })];
  for(const formula of formulas) {
    const sell = (price, modifiers) => vm.runInNewContext(`${formula}\ndefaultSellValue([0, 0], modifiers)`, { jokerPrice: [[price]], modifiers });
    assert.equal(sell(1, {}), 1);
    assert.equal(sell(5, { foil: true }), 3);
    assert.equal(sell(5, { holographic: true }), 4);
    assert.equal(sell(5, { polychrome: true }), 5);
  }
});

test('scores are not shown one point low because of floating point', () => {
  const source = read('manageWorkers.js');
  const { show } = vm.runInNewContext(`${source.slice(source.indexOf('function bigNumberWithCommas'))}\n;({ show: bigNumberWithCommas })`);
  assert.equal(show([9.2, 2], true), '920');
  assert.equal(show([9.199, 2], true), '919');
  for (let n = 1; n < 20000; n += 1) {
    const exponent = Math.floor(Math.log10(n));
    assert.equal(show([n / 10 ** exponent, exponent], true).replace(/,/g, ''), String(n));
  }
});
