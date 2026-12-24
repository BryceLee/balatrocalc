import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = {};
const context = vm.createContext({ window });
for (const file of ['save-editor-jokers.js', 'save-editor-visual.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
}
const editor = window.BalatroSaveVisual;
const jokers = window.BALATRO_SAVE_JOKERS;
const plain = (value) => JSON.parse(JSON.stringify(value));

function newSave() {
  return {
    BACK: { name: 'Red Deck', pos: { x: 0, y: 0 } },
    GAME: {
      hands_played: 7, inflation: 0, discount_percent: 0, bankrupt_at: 0, interest_amount: 1,
      max_jokers: 0, used_jokers: {}, probabilities: { normal: 1 },
      round_resets: { hands: 4, discards: 3, reroll_cost: 5 },
      current_round: { discards_left: 3, hands_left: 4, free_rerolls: 0, reroll_cost: 6, reroll_cost_increase: 1 },
    },
    cardAreas: {
      jokers: { cards: {}, config: { card_limit: 5, type: 'joker' } },
      hand: { cards: {}, config: { card_limit: 8, real_card_limit: 8, type: 'hand' } },
      deck: { cards: [{ sort_id: 52 }], config: { card_limit: 52 } },
    },
  };
}

test('has every Joker, with matching art ID and effect name', () => {
  assert.equal(Object.keys(jokers).length, 150);
  for (const [key, def] of Object.entries(jokers)) {
    const save = newSave();
    const card = editor.addJoker(save, key);
    assert.equal(card.save_fields.center, key);
    assert.equal(card.ability.name, def.name);
    assert.equal(card.ability.x_mult, def.config.Xmult || 1);
    assert.deepEqual(plain(card.ability.extra ?? null), plain(def.config.extra ?? null));
    if (typeof def.config.extra === 'object') {
      assert.notEqual(card.ability.extra, def.config.extra, 'cards must not share state');
    }
  }
});

test('adding then removing any Joker restores the run', () => {
  for (const key of Object.keys(jokers)) {
    for (const edition of ['', 'foil', 'holo', 'polychrome', 'negative']) {
      const save = newSave();
      const before = plain(save);
      editor.addJoker(save, key);
      editor.setEdition(save, 0, edition);
      editor.removeJoker(save, 0);
      before.cardAreas.jokers.cards = [];
      before.GAME.max_jokers = 1;
      assert.deepEqual(plain(save), before, `${key} ${edition}`);
    }
  }
});

test('applies run-wide effects that the game does not redo on load', () => {
  const save = newSave();
  for (const key of ['j_troubadour', 'j_stuntman', 'j_credit_card', 'j_chaos', 'j_oops', 'j_to_the_moon', 'j_merry_andy']) {
    editor.addJoker(save, key);
  }
  // Hand size: 8 + 2 (Troubadour) - 2 (Stuntman) - 1 (Merry Andy).
  assert.equal(save.cardAreas.hand.config.card_limit, 7);
  assert.equal(save.GAME.round_resets.hands, 3);
  assert.equal(save.GAME.round_resets.discards, 6);
  assert.equal(save.GAME.current_round.discards_left, 6);
  assert.equal(save.GAME.bankrupt_at, -20);
  assert.equal(save.GAME.current_round.reroll_cost, 0);
  assert.equal(save.GAME.probabilities.normal, 2);
  assert.equal(save.GAME.interest_amount, 2);
});

test('negative edition moves the slot limit once, including on replace', () => {
  const save = newSave();
  editor.addJoker(save, 'j_blueprint');
  editor.setEdition(save, 0, 'negative');
  editor.setEdition(save, 0, 'negative');
  assert.equal(editor.getSlots(save), 6);
  editor.replaceJoker(save, 0, 'j_perkeo');
  assert.equal(editor.getSlots(save), 6);
  assert.equal(editor.getJokers(save)[0].edition.type, 'negative');
  assert.deepEqual(plain(save.GAME.used_jokers), { j_perkeo: true });
  editor.setEdition(save, 0, '');
  assert.equal(editor.getSlots(save), 5);
});

test('a debuffed Joker does not have its effect removed twice', () => {
  const save = newSave();
  editor.addJoker(save, 'j_juggler');
  const card = editor.getJokers(save)[0];
  save.cardAreas.hand.config.card_limit = 8;
  save.cardAreas.hand.config.real_card_limit = 8;
  card.added_to_deck = false;
  editor.removeJoker(save, 0);
  assert.equal(save.cardAreas.hand.config.card_limit, 8);
});

test('keeps order, unique ids and game prices', () => {
  const save = newSave();
  ['j_joker', 'j_blueprint', 'j_perkeo'].forEach((key) => editor.addJoker(save, key));
  editor.moveJoker(save, 2, -1);
  assert.deepEqual(plain(editor.getJokers(save).map((card) => [card.save_fields.center, card.rank, card.sort_id])),
    [['j_joker', 1, 53], ['j_perkeo', 2, 55], ['j_blueprint', 3, 54]]);
  editor.setEdition(save, 2, 'polychrome');
  const blueprint = editor.getJokers(save)[2];
  assert.equal(blueprint.cost, 15);
  assert.equal(blueprint.sell_cost, 7);
});

test('only offers itself for run saves', () => {
  assert.equal(editor.isRunSave(newSave()), true);
  assert.equal(editor.isRunSave({ MEMORY: {} }), false);
  assert.equal(editor.isRunSave(null), false);
});

function deckSave() {
  const save = newSave();
  save.cardAreas.deck.cards = {};
  for (const suit of 'SHCD') for (const rank of 'AKQJT98765432') editor.addCard(save, suit, rank);
  return save;
}
const deckCards = (save) => editor.getDeck(save).map((entry) => entry.card);
const find = (save, key) => deckCards(save).find((card) => card.save_fields.card === key);

test('builds a standard deck with unique ids and the matching limit', () => {
  const save = deckSave();
  const cards = deckCards(save);
  assert.equal(cards.length, 52);
  assert.equal(save.cardAreas.deck.config.card_limit, 52);
  assert.equal(new Set(cards.map((card) => card.sort_id)).size, 52);
  assert.equal(new Set(cards.map((card) => card.playing_card)).size, 52);
  const { name, id, nominal, face_nominal: face, suit_nominal: suit } = find(save, 'S_K').base;
  assert.deepEqual([name, id, nominal, face, suit], ['King of Spades', 13, 10, 0.3, 0.04]);
});

test('enhancement changes replace the effect but keep earned chips', () => {
  const save = deckSave();
  const card = find(save, 'H_9');
  card.ability.perma_bonus = 15;
  editor.setEnhancement(save, card, 'm_glass');
  assert.equal(card.ability.x_mult, 2);
  editor.setEnhancement(save, card, 'm_steel');
  assert.equal(card.ability.x_mult, 1);
  assert.equal(card.ability.h_x_mult, 1.5);
  assert.equal(card.ability.extra, undefined);
  assert.equal(card.ability.perma_bonus, 15);
  assert.equal(card.label, 'Steel Card');
  editor.setEnhancement(save, card, 'c_base');
  assert.equal(card.ability.set, 'Default');
  assert.equal(card.ability.order, undefined);
});

test('rank, suit, edition and seal can be set and cleared', () => {
  const save = deckSave();
  const card = find(save, 'D_2');
  editor.setFace(save, card, 'C', 'T');
  assert.deepEqual([card.save_fields.card, card.base.value, card.base.suit, card.base.id], ['C_T', '10', 'Clubs', 10]);
  editor.setCardEdition(save, card, 'polychrome');
  editor.setSeal(card, 'Red');
  assert.deepEqual([card.edition.x_mult, card.seal, card.cost], [1.5, 'Red', 6]);
  editor.setCardEdition(save, card, '');
  editor.setSeal(card, '');
  assert.equal('edition' in card || 'seal' in card, false);
  assert.equal(card.cost, 1);
});

test('duplicates are independent and removal works across piles', () => {
  const save = deckSave();
  const card = find(save, 'S_A');
  editor.setEnhancement(save, card, 'm_glass');
  const copy = editor.duplicateCard(save, card);
  editor.setEnhancement(save, copy, 'm_steel');
  assert.equal(card.ability.name, 'Glass Card');
  assert.equal(save.cardAreas.deck.config.card_limit, 53);
  save.cardAreas.hand.cards = [save.cardAreas.deck.cards.pop()];
  const inHand = save.cardAreas.hand.cards[0];
  assert.equal(editor.removeCards(save, [inHand, copy]), true);
  assert.equal(save.cardAreas.hand.cards.length, 0);
  assert.equal(save.cardAreas.deck.config.card_limit, 51);
  assert.deepEqual(plain(deckCards(save).map((c) => c.playing_card).sort((a, b) => a - b)), Array.from({ length: 51 }, (_, i) => i + 1));
  assert.equal(editor.removeCards(save, deckCards(save)), false);
  assert.equal(deckCards(save).length, 51);
});

test('edits during a boss blind refresh the debuff flag', () => {
  const save = deckSave();
  save.BLIND = { name: 'The Goad', debuff: { suit: 'Spades' } };
  const card = find(save, 'H_A');
  editor.setFace(save, card, 'S', 'A');
  assert.equal(card.debuff, true);
  editor.setEnhancement(save, card, 'm_stone');
  assert.equal(card.debuff, false);
  save.BLIND.disabled = true;
  editor.setEnhancement(save, card, 'm_wild');
  assert.equal(card.debuff, false);
});
