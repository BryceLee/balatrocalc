// The small playable example on /jokers/<name>/ pages. Scores come from breakdown.js, the same
// engine the calculator uses. tools/build-joker-pages.mjs runs this file too, so the HTML that is
// published already contains the scored example and nothing moves when the script starts.
//
// breakdown.js expects these names, which cards.js provides on the calculator page.
var HAND_NAMES = ['Flush Five', 'Flush House', 'Five of a Kind', 'Straight Flush', 'Four of a Kind', 'Full House', 'Flush', 'Straight', 'Three of a Kind', 'Two Pair', 'Pair', 'High Card'];
var hands = HAND_NAMES.map((name) => ({ name }));
var suitNames = ['Hearts', 'Clubs', 'Diamonds', 'Spades'];
var rankNames = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'];
var uiText = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (all, key) => vars[key] ?? all);
var suitText = (suit) => suitNames[suit];
var multc = '', prodc = '', chipc = '', probc = '', endc = '';

var JokerExample = (function () {
  const RANKS = '23456789TJQKA';
  const SUITS = 'HCDS';
  const ENHANCEMENTS = ['Plain', 'Bonus', 'Mult', 'Wild', 'Glass', 'Steel', 'Stone', 'Gold', 'Lucky'];
  // Enhancement number -> art in Enhancers.png, and the number used in calculator links.
  const ART = ['-71px 0', '-71px -95px', '-142px -95px', '-213px -95px', '-355px -95px', '-426px -95px', '-355px 0', '71px 0', '-284px -95px'];
  const LINK_CODES = [0, 3, 4, 7, 2, 5, 6, 0, 1];
  const SOUL_ART = { '8,3': 3, '8,4': 4, '8,5': 5, '8,6': 6, '8,7': 7, '12,4': 2 };
  const MAX_JOKERS = 5;
  const MAX_PLAYED = 5;

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // 'KH', 'KH/glass'
  function parseCard(text) {
    const [name, enhancement = 'plain'] = text.split('/');
    return { rank: RANKS.indexOf(name[0]), suit: SUITS.indexOf(name[1]), enh: ENHANCEMENTS.findIndex((e) => e.toLowerCase() === enhancement) };
  }

  function board(state) {
    const card = (c, index) => [c.rank, c.suit, 0, c.enh, 0, 0, false, index];
    return {
      cards: state.played.map(card),
      cardsInHand: state.held.map((c, i) => card(c, state.played.length + i)),
      jokers: state.jokers.map((j, i) => [j.id[0] * 10 + j.id[1], j.value, 0, false, j.sell, i]),
      hands: HAND_NAMES.map((name) => {
        const h = state.hands[name] || {};
        return [h.level || 1, 0, h.played || 0, h.round || 0];
      }),
    };
  }

  function run(state, Hand, best) {
    const hand = new Hand(clone(board(state)));
    hand.compileAll();
    const [mantissa, exponent, chips, mult] = best ? hand.simulateBestHand() : hand.simulateWorstHand();
    return {
      // The game rounds the final score down. Tiny float errors must not lose a point.
      score: Math.floor(mantissa * 10 ** exponent * (1 + 1e-12)),
      chips,
      mult: mult[0] * 10 ** mult[1],
      type: HAND_NAMES[hand.typeOfHand],
      lines: hand.breakdown.map((line) => ({ text: line.description, chips: line.chips, mult: line.mult[0] * 10 ** line.mult[1], cards: line.cards.length })),
    };
  }

  function score(state, Hand) {
    if (!state.played.length) return null;
    const worst = run(state, Hand, false);
    return { ...worst, best: run(state, Hand, true) };
  }

  function number(value) {
    if (value >= 1e11) return value.toExponential(2).replace('e+', 'e');
    return (Math.round(value * 100) / 100).toLocaleString('en-US');
  }

  // Same bit layout as save-to-calculator.js; hand-url.js reads it.
  function link(state) {
    const bits = [];
    const gold = [];
    const push = (value, size) => { for (let i = 0; i < size; i += 1) bits.push(Math.floor(value / 2 ** i) % 2); };
    const optional = (value) => { push(value ? 1 : 0, 1); if (value) push(value, 16); };
    push(state.jokers.length, 16);
    for (const joker of state.jokers) {
      push(joker.id[0], 4); push(joker.id[1], 4); push(0, 1);
      push(joker.value ? 1 : 0, 1);
      if (joker.value) { push(0, 1); push(joker.value, 15); }
      push(1, 1); push(joker.sell, 16);
    }
    const cards = [...state.played, ...state.held];
    push(cards.length, 16);
    push(state.played.length, 3);
    for (const card of cards) {
      push(card.suit, 2); push(card.rank, 4); push(0, 1); push(LINK_CODES[card.enh], 3); push(0, 1);
      gold.push(card.enh === 7 ? 1 : 0, 0);
    }
    push(0, 2);
    const levels = HAND_NAMES.map((name) => state.hands[name] || {});
    for (const h of levels) { const level = h.level || 1; push(level === 1 ? 0 : 1, 1); if (level !== 1) push(level, 16); }
    push(0, 1);
    push(1, 1);
    for (const h of levels) { push(h.round ? 1 : 0, 1); optional(h.played || 0); }
    const encode = (list) => {
      let text = '';
      for (let i = 0; i < list.length; i += 8) text += String.fromCharCode(parseInt(list.slice(i, i + 8).join('').padEnd(8, '0'), 2));
      return btoa(text).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    };
    return `/?h=${encode(bits)}${gold.includes(1) ? `&g=${encode(gold)}` : ''}`;
  }

  // The value counter: what the number means and what it shows as.
  const VALUES = {
    'Canio': (v) => `X${v + 1}`, 'Yorick': (v) => `X${Math.max(1, v)}`, 'Hologram': (v) => `X${1 + v / 4}`,
    'Constellation': (v) => `X${(1 + v / 10).toFixed(1)}`, 'Vampire': (v) => `X${(1 + v / 10).toFixed(1)}`,
    'Steel Joker': (v) => `X${(1 + v / 5).toFixed(1)}`, 'Glass Joker': (v) => `X${1 + v * 0.75}`,
    'Lucky Cat': (v) => `X${1 + v / 4}`, 'Campfire': (v) => `X${1 + v / 4}`, 'Obelisk': (v) => `X${(1 + v / 5).toFixed(1)}`,
    'Joker Stencil': (v) => `X${v + 1}`, 'Bull': (v) => `$${v}`, 'Bootstraps': (v) => `$${v * 5}`, 'Wee Joker': (v) => `+${v * 8}`,
    'The Idol': (v) => `${rankNames[Math.floor(v / 4)]} of ${suitNames[v % 4]}`,
  };
  const valueText = (joker) => (VALUES[joker.name] ? VALUES[joker.name](joker.value) : '');

  const button = (action, index, label, text, disabled) =>
    `<button type="button" data-do="${action}" data-i="${index}" aria-label="${escape(label)}"${disabled ? ' disabled' : ''}>${text}</button>`;

  function jokerHtml(joker, index, count) {
    const [row, column] = joker.id;
    const soul = SOUL_ART[`${row},${column}`];
    const art = `${soul === undefined ? '' : `url(/assets/Jokers.webp) -${71 * soul}px -855px, `}url(/assets/Jokers.webp) -${71 * column}px -${95 * row}px`;
    const value = valueText(joker);
    return `<li class="exTile"><span class="exArt exArt--joker" style="background:${art}" role="img" aria-label="${escape(joker.name)}"></span>` +
      `<span class="exName">${escape(joker.name)}</span><span class="exValue">${escape(value) || '&nbsp;'}</span><span class="exTools">` +
      button('joker-left', index, `Move ${joker.name} left`, '&lt;', index === 0) +
      button('joker-remove', index, `Remove ${joker.name}`, '&times;') +
      button('joker-right', index, `Move ${joker.name} right`, '&gt;', index === count - 1) + '</span></li>';
  }

  function cardHtml(card, index, zone, count) {
    const name = `${rankNames[card.rank]} of ${suitNames[card.suit]}`;
    const face = card.enh === 6 ? '' : `url(/assets/8BitDeck.webp) -${71 * card.rank}px -${95 * card.suit}px, `;
    const move = zone === 'played' ? 'hold' : 'play';
    return `<li class="exTile"><button type="button" class="exArt" data-do="${move}" data-i="${index}" style="background:${face}url(/assets/Enhancers.webp) ${ART[card.enh]}" aria-label="${ENHANCEMENTS[card.enh]} ${name}: ${zone === 'played' ? 'keep it in hand' : 'play it'}"></button>` +
      `<select data-do="${zone}-enh" data-i="${index}" aria-label="Enhancement of ${name}">${ENHANCEMENTS.map((e, i) => `<option value="${i}"${i === card.enh ? ' selected' : ''}>${e}</option>`).join('')}</select>` +
      `<span class="exTools">${button(`${zone}-left`, index, `Move ${name} left`, '&lt;', index === 0)}${button(`${zone}-right`, index, `Move ${name} right`, '&gt;', index === count - 1)}</span></li>`;
  }

  // Everything inside the example that changes. `config` holds the stepper and the Jokers to offer.
  function render(state, config, Hand) {
    const result = score(state, Hand);
    const list = (items) => items || '<li class="exEmpty">none</li>';
    const level = result ? (state.hands[result.type] || {}).level || 1 : 1;
    const stepped = config.stepper && state.jokers.find((j) => j.name === config.stepper.joker);
    const same = result && Math.abs(result.score - result.best.score) < 0.5;
    return `<div class="exResult" aria-live="polite">${result
      ? `<strong class="exScore">${number(result.score)}${same ? '' : ` &ndash; ${number(result.best.score)}`}</strong>` +
        `<span class="exSum"><b class="exChips">${number(result.chips)}</b> &times; <b class="exMult">${number(result.mult)}${same ? '' : ` &ndash; ${number(result.best.mult)}`}</b></span>` +
        `<span class="exType">${result.type}, level ${level}${same ? '' : ' &middot; worst to best luck'}</span>`
      : '<strong class="exScore">0</strong><span class="exSum">&nbsp;</span><span class="exType">Play at least one card</span>'}</div>` +
      `<div class="exControls"><span class="exCounter">${button('level', -1, 'Lower the hand level', '-', level <= 1 || !result)}<span>Hand level <b>${level}</b></span>${button('level', 1, 'Raise the hand level', '+', !result)}</span>` +
      (config.stepper ? `<span class="exCounter">${button('step', -1, `Lower ${config.stepper.joker}`, '-', !stepped || stepped.value <= (config.stepper.min || 0))}<span>${escape(config.stepper.label)} <b>${stepped ? (config.stepper.joker === 'Bootstraps' ? stepped.value * 5 : stepped.value) : 0}</b></span>${button('step', 1, `Raise ${config.stepper.joker}`, '+', !stepped || stepped.value >= config.stepper.max)}</span>` : '') + '</div>' +
      `<h3>Jokers <small>left to right</small></h3><ul class="exRow">${list(state.jokers.map((j, i) => jokerHtml(j, i, state.jokers.length)).join(''))}</ul>` +
      `<label class="exAdd">Add a Joker <select data-do="joker-add"${state.jokers.length >= MAX_JOKERS ? ' disabled' : ''}><option value="">choose</option>${config.offer.map((j, i) => `<option value="${i}">${escape(j.name)}</option>`).join('')}</select></label>` +
      `<div class="exZones"><div><h3>Played <small>click a card to hold it</small></h3><ul class="exRow">${list(state.played.map((c, i) => cardHtml(c, i, 'played', state.played.length)).join(''))}</ul></div>` +
      `<div><h3>Held in hand <small>click a card to play it</small></h3><ul class="exRow">${list(state.held.map((c, i) => cardHtml(c, i, 'held', state.held.length)).join(''))}</ul></div></div>` +
      (result ? `<details class="exSteps"${config.open ? ' open' : ''}><summary>Step by step${same ? '' : ' (worst luck)'}</summary><ol>${result.lines.map((l) => `<li><span>${l.text}</span><span><b class="exChips">${number(l.chips)}</b> &times; <b class="exMult">${number(l.mult)}</b></span></li>`).join('')}</ol></details>` : '') +
      `<a class="guideBtn exOpen" href="${escape(result ? link(state) : '/')}">Open this hand in the full calculator</a>`;
  }

  const swap = (list, a, b) => { if (list[a] && list[b]) [list[a], list[b]] = [list[b], list[a]]; };

  function start(root) {
    const config = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    const view = root.querySelector('.exView');
    const tabs = [...root.querySelectorAll('[data-case]')];
    let state = clone(config.cases[0]);
    let used = false;

    const draw = (focus) => {
      const steps = view.querySelector('.exSteps');
      config.open = Boolean(steps && steps.open);
      view.innerHTML = render(state, config, BreakdownHand);
      if (focus) {
        const target = view.querySelector(focus);
        if (target && !target.disabled) target.focus({ preventScroll: true });
      }
    };
    const act = (action, i, value) => {
      const [zone, verb] = action.split('-');
      if (zone === 'joker') {
        if (verb === 'left') swap(state.jokers, i, i - 1);
        if (verb === 'right') swap(state.jokers, i, i + 1);
        if (verb === 'remove') state.jokers.splice(i, 1);
        if (verb === 'add' && value !== '' && state.jokers.length < MAX_JOKERS) state.jokers.push(clone(config.offer[value]));
      } else if (action === 'hold') state.held.push(...state.played.splice(i, 1));
      else if (action === 'play') { if (state.played.length < MAX_PLAYED) state.played.push(...state.held.splice(i, 1)); }
      else if (action === 'level') {
        const { type } = score(state, BreakdownHand);
        const hand = state.hands[type] || (state.hands[type] = {});
        hand.level = Math.max(1, (hand.level || 1) + i);
      } else if (action === 'step') {
        const joker = state.jokers.find((j) => j.name === config.stepper.joker);
        const { min = 0, max, step = 1 } = config.stepper;
        joker.value = Math.max(min, Math.min(max, joker.value + i * step));
      } else if (verb === 'enh') state[zone][i].enh = Number(value);
      else if (verb === 'left') swap(state[zone], i, i - 1);
      else if (verb === 'right') swap(state[zone], i, i + 1);
      tabs.forEach((tab) => tab.setAttribute('aria-pressed', 'false'));
      draw(`[data-do="${action}"]${i === undefined ? '' : `[data-i="${i}"]`}`);
      if (!used && window.plausible) window.plausible('Joker Example Used', { props: { joker: config.name } });
      used = true;
    };
    view.addEventListener('click', (event) => {
      const target = event.target.closest('button[data-do]');
      if (target) act(target.dataset.do, Number(target.dataset.i));
    });
    view.addEventListener('change', (event) => {
      const target = event.target.closest('select[data-do]');
      if (target) act(target.dataset.do, target.dataset.i === undefined ? undefined : Number(target.dataset.i), target.value);
    });
    tabs.forEach((tab, index) => tab.addEventListener('click', () => {
      state = clone(config.cases[index]);
      tabs.forEach((other) => other.setAttribute('aria-pressed', String(other === tab)));
      draw();
    }));
  }

  return { parseCard, board, score, render, link, number, start, RANKS, SUITS };
})();

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    // `class Hand` in breakdown.js is not a window property.
    window.BreakdownHand = Hand;
    document.querySelectorAll('[data-joker-example]').forEach(JokerExample.start);
  });
}
