import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = (file) => fs.readFileSync(file, 'utf8');
const window = {};
const saveContext = vm.createContext({ window, btoa });
for (const file of ['save-editor-jokers.js', 'save-editor-visual.js', 'save-to-calculator.js']) vm.runInContext(read(file), saveContext);
const editor = window.BalatroSaveVisual;
const { build } = window.BalatroSaveToCalculator;
const DEFS = window.BALATRO_SAVE_JOKERS;
const HANDS = ['Flush Five', 'Flush House', 'Five of a Kind', 'Straight Flush', 'Four of a Kind', 'Full House', 'Flush', 'Straight', 'Three of a Kind', 'Two Pair', 'Pair', 'High Card'];

function newRun() {
  const save = {
    BACK: { name: 'Red Deck', key: 'b_red', pos: { x: 0, y: 0 } },
    BLIND: { name: 'Small Blind' },
    GAME: {
      dollars: 23, hands_played: 9, skips: 3, starting_deck_size: 52, used_vouchers: {},
      inflation: 0, discount_percent: 0, used_jokers: {}, probabilities: { normal: 1 },
      consumeable_usage: { c_pluto: { set: 'Planet' }, c_mars: { set: 'Planet' }, c_fool: { set: 'Tarot' } },
      consumeable_usage_total: { tarot: 6 },
      hands: Object.fromEntries(HANDS.map((name) => [name, { level: 1, played: 0, played_this_round: 0 }])),
      round_resets: { hands: 4, discards: 3, reroll_cost: 5 },
      current_round: {
        hands_left: 1, discards_left: 2, free_rerolls: 0,
        idol_card: { suit: 'Clubs', rank: 'King', id: 13 }, mail_card: { rank: '7', id: 7 },
        ancient_card: { suit: 'Spades' }, castle_card: { suit: 'Hearts' },
      },
    },
    cardAreas: {
      jokers: { cards: {}, config: { card_limit: 5 } },
      consumeables: { cards: {} },
      hand: { cards: [], config: { card_limit: 8, real_card_limit: 8 } },
      deck: { cards: {}, config: { card_limit: 52 } },
    },
  };
  for (const suit of 'SHCD') for (const rank of 'AKQJT98765432') editor.addCard(save, suit, rank);
  return save;
}

function draw(save, ...keys) {
  const { deck, hand } = save.cardAreas;
  return keys.map((key) => {
    const at = deck.cards.findIndex((card) => card.save_fields.card === key);
    const [card] = deck.cards.splice(at, 1);
    hand.cards.push(card);
    return card;
  });
}

// Runs the calculator's own link reader and records what it loads.
function load(url) {
  const cards = vm.createContext({ console, hands: HANDS.map((name) => ({ name })) });
  vm.runInContext(`${read('cards.js')};this.texts = jokerTexts; this.render = renderJokerDescription;`, cards);
  const out = { jokers: [], cards: [], toggles: [] };
  const flags = () => ({ foil: false, holographic: false, polychrome: false, disabled: false });
  const cell = () => ({ children: [{ innerText: '' }], innerText: '' });
  const context = vm.createContext({
    URL, URLSearchParams, atob, btoa, history: { replaceState() {} },
    window: { location: new URL(url, 'https://example.test') },
    optimizeJokers: true, optimizeCards: true, theFlint: false, plasmaDeck: false, observatory: false, theEye: false,
    jokerValue: 0, jmodifiers: flags(), modifiers: flags(), playfieldJokers: {}, playfieldCards: {}, bestHand: [], bestJokers: [],
    hands: HANDS.map((name) => ({ name, level: 1, planets: 0, played: 0, playedThisRound: 0 })),
    handLevels: { children: HANDS.map(() => ({ children: [cell(), cell()] })) },
    setModifierString() {}, redrawPlayfield() {},
  });
  Object.assign(context, {
    toggleJoker() { context.optimizeJokers = !context.optimizeJokers; },
    toggleCard() { context.optimizeCards = !context.optimizeCards; },
    toggleTheFlint() { context.theFlint = true; }, togglePlasma() { context.plasmaDeck = true; },
    toggleObservatory() { context.observatory = true; }, toggleTheEye() { context.theEye = true; },
    incrementLevel(by, i) { context.hands[i].level += by; }, incrementPlanet(by, i) { context.hands[i].planets += by; },
    addJoker(row, column, sell) {
      out.jokers.push({ name: cards.texts[row][column][0], value: context.jokerValue, sell, ...context.jmodifiers,
        text: cards.render(row, column, { jokerValue: context.jokerValue }).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') });
    },
    addCard(suit, rank) { out.cards.push({ suit: ['Spades', 'Hearts', 'Clubs', 'Diamonds'][suit], rank: rank + 2, ...context.modifiers }); },
  });
  vm.runInContext(read('hand-url.js'), context);
  return Object.assign(out, context);
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const on = (item) => Object.keys(item).filter((key) => item[key] === true).sort();

test('all 150 Jokers arrive as the same Joker with the save\'s sell value', () => {
  for (const [key, def] of Object.entries(DEFS)) {
    const save = newRun();
    draw(save, 'S_A');
    editor.addJoker(save, key).sell_cost = 37;
    const { jokers } = load(build(save).url);
    assert.equal(jokers.length, 1);
    const name = jokers[0].name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    assert.equal(name, def.title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), key);
    assert.equal(jokers[0].sell, 37);
  }
});

test('Joker values match what the game shows on the card', () => {
  // [key, stored ability fields, text the calculator must show]
  const cases = [
    ['j_ceremonial', { mult: 14 }, '+14'], ['j_green_joker', { mult: 11 }, '+11'], ['j_ride_the_bus', { mult: 7 }, '+7'],
    ['j_red_card', { mult: 9 }, '+9'], ['j_flash', { mult: 12 }, '+12'], ['j_trousers', { mult: 6 }, '+6'], ['j_popcorn', { mult: 12 }, '+12 Mult'],
    ['j_wee', { extra: { chips: 48, chip_mod: 8 } }, '+48'], ['j_runner', { extra: { chips: 45, chip_mod: 15 } }, '+45'],
    ['j_square', { extra: { chips: 28, chip_mod: 4 } }, '+28'], ['j_castle', { extra: { chips: 33, chip_mod: 3 } }, '+33'],
    ['j_ice_cream', { extra: { chips: 65, chip_mod: 5 } }, '+65'],
    ['j_glass', { x_mult: 2.5 }, '2.5'], ['j_hit_the_road', { x_mult: 2 }, 'Currently X2'], ['j_madness', { x_mult: 3.5 }, '3.5'],
    ['j_constellation', { x_mult: 1.7 }, '1.7'], ['j_vampire', { x_mult: 1.3 }, '1.3'], ['j_obelisk', { x_mult: 1.6 }, '1.6'],
    ['j_hologram', { x_mult: 4.25 }, '4.25'], ['j_lucky_cat', { x_mult: 2.75 }, '2.75'], ['j_campfire', { x_mult: 1.75 }, '1.75'],
    ['j_ramen', { x_mult: 1.63 }, '1.63'], ['j_throwback', {}, '1.75'], ['j_yorick', { x_mult: 4 }, 'Currently X4'],
    ['j_caino', { caino_xmult: 5 }, 'Currently X5'], ['j_fortune_teller', {}, 'Currently 6'], ['j_satellite', {}, 'Currently $2'],
    ['j_bull', {}, '+46'], ['j_bootstraps', {}, '+8'], ['j_blue_joker', {}, '+100'], ['j_banner', {}, '+60'],
    ['j_acrobat', {}, 'Currently active'], ['j_dusk', {}, 'Currently active'], ['j_mystic_summit', {}, 'Currently inactive'],
    ['j_idol', {}, 'King of Clubs'], ['j_mail', {}, ' 7 '], ['j_ancient', {}, 'Spade'], ['j_todo_list', { to_do_poker_hand: 'Full House' }, 'Full House'],
    ['j_loyalty_card', { hands_played_at_create: 6 }, '2 remaining'], ['j_loyalty_card', { hands_played_at_create: 4 }, '0 remaining'],
    ['j_stencil', {}, 'Currently X5'], ['j_invisible', { invis_rounds: 1 }, '1 /2'], ['j_selzer', { extra: 4 }, 'next 4 hands'],
    ['j_rocket', { extra: { dollars: 7, increase: 2 } }, '$7'], ['j_turtle_bean', { extra: { h_size: 3, h_mod: 1 } }, '+3'],
    ['j_cloud_9', {}, '$4'], ['j_stone', {}, '+0'], ['j_steel_joker', {}, 'Currently X1 '], ['j_erosion', {}, '+0'],
  ];
  for (const [key, ability, text] of cases) {
    const save = newRun();
    draw(save, 'S_A', 'S_K');
    Object.assign(editor.addJoker(save, key).ability, ability);
    const [joker] = load(build(save).url).jokers;
    assert.ok(joker.text.includes(text), `${key}: "${joker.text}" should show "${text}"`);
  }
});

test('Jokers that count the deck see every pile', () => {
  const save = newRun();
  const [ace, king, nine] = draw(save, 'S_A', 'S_K', 'H_9');
  editor.setEnhancement(save, ace, 'm_steel');
  editor.setEnhancement(save, king, 'm_stone');
  editor.setEnhancement(save, nine, 'm_stone');
  editor.removeCards(save, save.cardAreas.deck.cards.slice(0, 5));
  for (const key of ['j_steel_joker', 'j_stone', 'j_cloud_9', 'j_drivers_license', 'j_erosion']) editor.addJoker(save, key);
  const nines = editor.getDeck(save).filter(({ card }) => card.base.id === 9).length - 1;
  assert.deepEqual(load(build(save).url).jokers.map((joker) => joker.value), [1, 2, nines, 3, 5]);
});

test('hand cards keep suit, rank, edition, enhancement and seal', () => {
  const save = newRun();
  const [a, b, c, d, e] = draw(save, 'S_A', 'H_K', 'C_T', 'D_2', 'H_3');
  editor.setEnhancement(save, a, 'm_glass'); editor.setCardEdition(save, a, 'polychrome'); editor.setSeal(a, 'Red');
  editor.setEnhancement(save, b, 'm_gold'); editor.setSeal(b, 'Gold');
  editor.setEnhancement(save, c, 'm_lucky'); editor.setCardEdition(save, c, 'holo');
  editor.setEnhancement(save, d, 'm_bonus'); editor.setCardEdition(save, d, 'foil'); editor.setSeal(d, 'Blue');
  e.debuff = true;
  e.ability.perma_bonus = 10;
  const built = build(save);
  const state = load(built.url);
  assert.deepEqual(state.cards.map((card) => [card.suit, card.rank, ...on(card)]), [
    ['Spades', 14, 'double', 'glass', 'polychrome'], ['Hearts', 13, 'gold', 'goldSeal'], ['Clubs', 10, 'chance', 'holographic'],
    ['Diamonds', 2, 'foil', 'increment'], ['Hearts', 3, 'disabled'],
  ]);
  assert.equal(state.optimizeCards, true, 'the calculator picks the hand');
  assert.equal(state.optimizeJokers, false, 'the Joker order of the save is kept');
  assert.match(built.notes.join(), /Hiker/);
});

test('hand levels, counts, deck, boss blind and planets come along', () => {
  const save = newRun();
  draw(save, 'S_A');
  save.BACK = { name: 'Plasma Deck', key: 'b_plasma', pos: { x: 0, y: 0 } };
  save.BLIND = { name: 'The Eye' };
  Object.assign(save.GAME.hands.Flush, { level: 12, played: 9, played_this_round: 1 });
  Object.assign(save.GAME.hands.Pair, { level: 0, played: 3 });
  save.GAME.used_vouchers.v_observatory = true;
  const planet = (hand) => ({ ability: { consumeable: { hand_type: hand } } });
  save.cardAreas.consumeables.cards = [planet('Flush'), planet('Flush'), planet('Pair'), { ability: { consumeable: {} } }];
  const state = load(build(save).url);
  const of = (name) => plain(state.hands[HANDS.indexOf(name)]);
  assert.deepEqual(of('Flush'), { name: 'Flush', level: 12, planets: 2, played: 9, playedThisRound: 1 });
  assert.deepEqual(of('Pair'), { name: 'Pair', level: 0, planets: 1, played: 3, playedThisRound: 0 });
  assert.deepEqual([state.plasmaDeck, state.observatory, state.theEye, state.theFlint], [true, true, true, false]);
  save.BLIND = { name: 'The Flint' };
  assert.equal(load(build(save).url).theFlint, true);
  save.BLIND.disabled = true;
  assert.equal(load(build(save).url).theFlint, false);
});

test('order, editions, debuffs and modded Jokers', () => {
  const save = newRun();
  ['j_blueprint', 'j_joker', 'j_baron', 'j_photograph', 'j_mime'].forEach((key) => editor.addJoker(save, key));
  ['foil', 'holo', 'polychrome', 'negative'].forEach((edition, i) => editor.setEdition(save, i, edition));
  editor.getJokers(save)[4].debuff = true;
  save.cardAreas.jokers.cards.splice(1, 0, { save_fields: { center: 'j_from_a_mod' }, ability: {} });
  const built = build(save);
  assert.deepEqual(load(built.url).jokers.map((joker) => [joker.name, ...on(joker)]),
    [['Blueprint', 'foil'], ['Joker', 'holographic'], ['Baron', 'polychrome'], ['Photograph'], ['Mime', 'disabled']]);
  assert.match(built.notes.join(), /1 modded Joker/);
  assert.match(built.notes.join(), /no cards in hand/);
});
