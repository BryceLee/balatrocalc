// Visual Joker and deck editor for run saves. The model half mirrors how Balatro 1.0.1o
// itself builds and changes cards (Card:set_ability, set_base, set_cost, add_to_deck,
// remove_from_deck), because the game does not re-apply those effects when it loads a save.
(function () {
  const JOKERS = window.BALATRO_SAVE_JOKERS || {};
  const EDITIONS = {
    foil: { label: 'Foil', cost: 2, data: { chips: 50, foil: true, type: 'foil' } },
    holo: { label: 'Holographic', cost: 3, data: { mult: 10, holo: true, type: 'holo' } },
    polychrome: { label: 'Polychrome', cost: 5, data: { x_mult: 1.5, polychrome: true, type: 'polychrome' } },
    negative: { label: 'Negative (+1 slot)', cost: 5, data: { negative: true, type: 'negative' } },
  };
  const CARD_EDITIONS = ['foil', 'holo', 'polychrome'];
  const ENHANCEMENTS = {
    c_base: { name: 'Default Base', label: 'Base Card', effect: 'Base', set: 'Default', pos: [1, 0], config: {} },
    m_bonus: { name: 'Bonus', label: 'Bonus Card', order: 2, pos: [1, 1], config: { bonus: 30 } },
    m_mult: { name: 'Mult', label: 'Mult Card', order: 3, pos: [2, 1], config: { mult: 4 } },
    m_wild: { name: 'Wild Card', label: 'Wild Card', order: 4, pos: [3, 1], config: {} },
    m_glass: { name: 'Glass Card', label: 'Glass Card', order: 5, pos: [5, 1], config: { Xmult: 2, extra: 4 } },
    m_steel: { name: 'Steel Card', label: 'Steel Card', order: 6, pos: [6, 1], config: { h_x_mult: 1.5 } },
    m_stone: { name: 'Stone Card', label: 'Stone Card', order: 7, pos: [5, 0], config: { bonus: 50 } },
    m_gold: { name: 'Gold Card', label: 'Gold Card', order: 8, pos: [6, 0], config: { h_dollars: 3 } },
    m_lucky: { name: 'Lucky Card', label: 'Lucky Card', order: 9, pos: [4, 1], config: { mult: 20, p_dollars: 20 } },
  };
  // `row` is the art row; colours are the game's default (not high-contrast) palette.
  const SUITS = {
    S: { name: 'Spades', row: 3, nominal: 4, colour: '403995' },
    H: { name: 'Hearts', row: 0, nominal: 3, colour: 'f03464' },
    C: { name: 'Clubs', row: 1, nominal: 2, colour: '235955' },
    D: { name: 'Diamonds', row: 2, nominal: 1, colour: 'f06b3f' },
  };
  const RANKS = {
    A: { name: 'Ace', id: 14, nominal: 11, face: 0.4 },
    K: { name: 'King', id: 13, nominal: 10, face: 0.3 },
    Q: { name: 'Queen', id: 12, nominal: 10, face: 0.2 },
    J: { name: 'Jack', id: 11, nominal: 10, face: 0.1 },
    T: { name: '10', id: 10, nominal: 10, face: 0 },
  };
  for (let n = 9; n >= 2; n -= 1) RANKS[n] = { name: String(n), id: n, nominal: n, face: 0 };
  // Object keys that look like numbers sort first, so keep the display order separately.
  const RANK_ORDER = 'AKQJT98765432'.split('');
  const SEALS = { Gold: [2, 0], Red: [5, 4], Blue: [6, 4], Purple: [4, 4] };
  const PLAYING_AREAS = ['deck', 'hand', 'discard', 'play'];
  const MAX_DECK = 500;
  const RARITIES = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Legendary' };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const num = (value, fallback) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

  function isRunSave(save) {
    const area = save && save.cardAreas && save.cardAreas.jokers;
    return Boolean(area && area.config && save.GAME);
  }

  // An empty Lua table parses as {}, so a run without Jokers has no array yet.
  function getJokers(save) {
    const area = save.cardAreas.jokers;
    if (!Array.isArray(area.cards)) area.cards = Object.values(area.cards || {});
    return area.cards;
  }

  function getSlots(save) {
    return num(save.cardAreas.jokers.config.card_limit, 5);
  }

  function setSlots(save, slots) {
    save.cardAreas.jokers.config.card_limit = Math.max(0, Math.min(999, Math.floor(slots)));
  }

  function changeSlots(save, delta) {
    save.cardAreas.jokers.config.card_limit = Math.max(0, getSlots(save) + delta);
  }

  function changeHandSize(save, delta) {
    const config = save.cardAreas.hand && save.cardAreas.hand.config;
    if (!config || !delta) return;
    config.real_card_limit = num(config.real_card_limit, num(config.card_limit, 8)) + delta;
    config.card_limit = Math.max(0, config.real_card_limit);
  }

  function updateRerollCost(game) {
    const round = game.current_round;
    const resets = game.round_resets || {};
    round.free_rerolls = Math.max(0, num(round.free_rerolls, 0));
    round.reroll_cost = round.free_rerolls > 0
      ? 0
      : num(resets.temp_reroll_cost, num(resets.reroll_cost, 5)) + num(round.reroll_cost_increase, 0);
  }

  // Run-wide effects a Joker applies once when gained (sign 1) and undoes when lost (sign -1).
  function applyPassive(save, card, sign) {
    const game = save.GAME;
    const ability = card.ability || {};
    const extra = ability.extra;
    const resets = game.round_resets || {};
    const round = game.current_round || {};

    changeHandSize(save, sign * num(ability.h_size, 0));
    if (num(ability.d_size, 0) > 0) {
      resets.discards = num(resets.discards, 3) + sign * ability.d_size;
      round.discards_left = Math.max(0, num(round.discards_left, 0) + sign * ability.d_size);
    }

    switch (ability.name) {
      case 'Credit Card':
        game.bankrupt_at = num(game.bankrupt_at, 0) - sign * num(extra, 0);
        break;
      case 'Chaos the Clown':
        round.free_rerolls = num(round.free_rerolls, 0) + sign;
        updateRerollCost(game);
        break;
      case 'Turtle Bean':
        changeHandSize(save, sign * num(extra && extra.h_size, 0));
        break;
      case 'Oops! All 6s':
        for (const key of Object.keys(game.probabilities || {})) {
          game.probabilities[key] *= sign > 0 ? 2 : 0.5;
        }
        break;
      case 'To the Moon':
        game.interest_amount = num(game.interest_amount, 1) + sign * num(extra, 0);
        break;
      case 'Troubadour':
        changeHandSize(save, sign * num(extra && extra.h_size, 0));
        resets.hands = num(resets.hands, 4) + sign * num(extra && extra.h_plays, 0);
        break;
      case 'Stuntman':
        changeHandSize(save, -sign * num(extra && extra.h_size, 0));
        break;
      default:
    }
  }

  function updateCost(save, card) {
    const game = save.GAME;
    const ability = card.ability || {};
    const type = card.edition && card.edition.type;
    card.extra_cost = num(game.inflation, 0) + (EDITIONS[type] ? EDITIONS[type].cost : 0);
    card.cost = Math.max(1, Math.floor(
      (num(card.base_cost, 1) + card.extra_cost + 0.5) * (100 - num(game.discount_percent, 0)) / 100
    ));
    if (ability.rental) card.cost = 1;
    card.sell_cost = Math.max(1, Math.floor(card.cost / 2)) + num(ability.extra_value, 0);
  }

  function nextSortId(save) {
    let max = 0;
    for (const area of Object.values(save.cardAreas)) {
      for (const card of Object.values((area && area.cards) || {})) {
        if (card) max = Math.max(max, num(card.sort_id, 0));
      }
    }
    return max + 1;
  }

  // Fields every card gets from Card:set_ability.
  function baseAbility(save, def, set) {
    const config = def.config;
    const ability = {
      name: def.name,
      set,
      mult: config.mult || 0,
      h_mult: config.h_mult || 0,
      h_x_mult: config.h_x_mult || 0,
      h_dollars: config.h_dollars || 0,
      p_dollars: config.p_dollars || 0,
      t_mult: config.t_mult || 0,
      t_chips: config.t_chips || 0,
      x_mult: config.Xmult || 1,
      h_size: config.h_size || 0,
      d_size: config.d_size || 0,
      extra_value: 0,
      type: config.type || '',
      perma_bonus: 0,
      bonus: config.bonus || 0,
      hands_played_at_create: num(save.GAME.hands_played, 0),
    };
    if (def.order !== undefined) ability.order = def.order;
    if (def.effect !== null) ability.effect = def.effect;
    if (config.extra !== undefined) ability.extra = clone(config.extra);
    return ability;
  }

  function buildAbility(save, key) {
    const def = JOKERS[key];
    const ability = baseAbility(save, def, 'Joker');

    if (def.name === 'Invisible Joker') ability.invis_rounds = 0;
    if (def.name === 'To Do List') ability.to_do_poker_hand = 'High Card';
    if (def.name === 'Caino') ability.caino_xmult = 1;
    if (def.name === 'Yorick') ability.yorick_discards = ability.extra.discards;
    if (def.name === 'Loyalty Card') {
      ability.burnt_hand = 0;
      ability.loyalty_remaining = ability.extra.every;
    }
    return ability;
  }

  function buildJoker(save, key) {
    const card = {
      sort_id: nextSortId(save),
      save_fields: { center: key },
      params: { discover: true, bypass_discovery_center: true, bypass_discovery_ui: true },
      base_cost: JOKERS[key].cost,
      facing: 'front',
      sprite_facing: 'front',
      debuff: false,
      added_to_deck: true,
      label: JOKERS[key].name,
      base: { nominal: 0, suit_nominal: 0, face_nominal: 0, times_played: 0 },
      ability: buildAbility(save, key),
      bypass_discovery_center: true,
      bypass_discovery_ui: true,
      bypass_lock: true,
    };
    if (save.BACK && save.BACK.pos) card.params.bypass_back = clone(save.BACK.pos);
    updateCost(save, card);
    return card;
  }

  function updateRanks(save) {
    getJokers(save).forEach((card, index) => { card.rank = index + 1; });
  }

  function centerOf(card) {
    return (card && card.save_fields && card.save_fields.center) || '';
  }

  function addJoker(save, key, index) {
    if (!JOKERS[key]) throw new Error(`Unknown Joker: ${key}`);
    const cards = getJokers(save);
    const card = buildJoker(save, key);
    cards.splice(index === undefined ? cards.length : index, 0, card);
    applyPassive(save, card, 1);
    save.GAME.used_jokers = save.GAME.used_jokers || {};
    save.GAME.used_jokers[key] = true;
    save.GAME.max_jokers = Math.max(num(save.GAME.max_jokers, 0), cards.length);
    updateRanks(save);
    return card;
  }

  function removeNegativeSlot(save, card) {
    const queued = card.ability && card.ability.queue_negative_removal;
    if (card.edition && card.edition.negative && (card.added_to_deck || queued)) changeSlots(save, -1);
    if (queued) delete card.ability.queue_negative_removal;
  }

  function removeJoker(save, index) {
    const cards = getJokers(save);
    const [card] = cards.splice(index, 1);
    if (!card) return;
    // A debuffed Joker has already had its passive effect undone by the game.
    if (card.added_to_deck) applyPassive(save, card, -1);
    removeNegativeSlot(save, card);
    const key = centerOf(card);
    if (save.GAME.used_jokers && !cards.some((other) => centerOf(other) === key)) {
      delete save.GAME.used_jokers[key];
    }
    updateRanks(save);
  }

  function replaceJoker(save, index, key) {
    const old = getJokers(save)[index];
    const edition = old && old.edition && old.edition.type;
    removeJoker(save, index);
    addJoker(save, key, index);
    if (EDITIONS[edition]) setEdition(save, index, edition);
  }

  function moveJoker(save, index, delta) {
    const cards = getJokers(save);
    const target = index + delta;
    if (target < 0 || target >= cards.length) return;
    [cards[index], cards[target]] = [cards[target], cards[index]];
    updateRanks(save);
  }

  function setEdition(save, index, type) {
    const card = getJokers(save)[index];
    removeNegativeSlot(save, card);
    delete card.edition;
    if (EDITIONS[type]) {
      card.edition = clone(EDITIONS[type].data);
      if (type === 'negative') {
        changeSlots(save, 1);
        if (!card.added_to_deck && card.ability) card.ability.queue_negative_removal = true;
      }
    }
    updateCost(save, card);
  }

  // ---- Playing cards ----

  // Every playing card in the run as { card, area }. Mid-round some are outside the deck pile.
  function getDeck(save) {
    const found = [];
    for (const area of PLAYING_AREAS) {
      const pile = save.cardAreas[area];
      if (!pile) continue;
      if (!Array.isArray(pile.cards)) pile.cards = Object.values(pile.cards || {});
      for (const card of pile.cards) if (card && card.playing_card) found.push({ card, area });
    }
    return found;
  }

  function cardKey(card) {
    return (card.save_fields && card.save_fields.card) || '';
  }

  function matchesSuit(save, card, suit) {
    const name = card.ability && card.ability.name;
    if (name === 'Stone Card') return false;
    if (name === 'Wild Card') return true;
    const isRed = (value) => value === 'Hearts' || value === 'Diamonds';
    if (getJokers(save).some((joker) => centerOf(joker) === 'j_smeared' && !joker.debuff)) {
      return isRed(card.base.suit) === isRed(suit);
    }
    return card.base.suit === suit;
  }

  // The debuff flag is stored per card, so an edit during a boss blind has to refresh it.
  function updateDebuff(save, card) {
    const blind = save.BLIND || {};
    const rule = blind.debuff || {};
    const isStone = card.ability.name === 'Stone Card';
    const isFace = getJokers(save).some((joker) => centerOf(joker) === 'j_pareidolia' && !joker.debuff)
      || (!isStone && card.base.id >= 11 && card.base.id <= 13);
    card.debuff = !blind.disabled && Boolean(
      (rule.suit && matchesSuit(save, card, rule.suit))
      || (rule.is_face === 'face' && isFace)
      || (blind.name === 'The Pillar' && card.ability.played_this_ante)
      || (rule.value && rule.value === card.base.value)
      || (rule.nominal && rule.nominal === card.base.nominal)
      || blind.name === 'Verdant Leaf'
    );
  }

  function suitColour(save, suit) {
    const same = getDeck(save).find(({ card }) => card.base && card.base.suit === suit.name && card.base.colour);
    if (same) return clone(same.card.base.colour);
    return [0, 2, 4].map((at) => parseInt(suit.colour.slice(at, at + 2), 16) / 255).concat(1);
  }

  function setFace(save, card, suitKey, rankKey) {
    const suit = SUITS[suitKey];
    const rank = RANKS[rankKey];
    if (!suit || !rank) throw new Error(`Unknown playing card: ${suitKey}_${rankKey}`);
    if (cardKey(card) === `${suitKey}_${rankKey}`) return;
    const old = card.base;
    card.save_fields.card = `${suitKey}_${rankKey}`;
    card.base = {
      name: `${rank.name} of ${suit.name}`,
      suit: suit.name,
      value: rank.name,
      nominal: rank.nominal,
      id: rank.id,
      suit_nominal: suit.nominal / 100,
      suit_nominal_original: num(old && old.suit_nominal_original, suit.nominal / 1000),
      face_nominal: rank.face,
      colour: suitColour(save, suit),
      times_played: 0,
    };
    if (!old) card.base.original_value = rank.name;
    updateDebuff(save, card);
  }

  function setEnhancement(save, card, key) {
    const def = ENHANCEMENTS[key];
    if (!def) throw new Error(`Unknown enhancement: ${key}`);
    if (centerOf(card) === key) return;
    const old = card.ability || {};
    card.save_fields.center = key;
    card.ability = baseAbility(save, { effect: def.label, ...def }, def.set || 'Enhanced');
    card.ability.perma_bonus = num(old.perma_bonus, 0);
    if (old.forced_selection) card.ability.forced_selection = true;
    card.label = def.label;
    card.base_cost = 1;
    updateCost(save, card);
    updateDebuff(save, card);
  }

  function setCardEdition(save, card, type) {
    delete card.edition;
    if (CARD_EDITIONS.includes(type)) card.edition = clone(EDITIONS[type].data);
    updateCost(save, card);
  }

  function setSeal(card, seal) {
    if (SEALS[seal]) card.seal = seal;
    else delete card.seal;
  }

  function putInDeck(save, card) {
    const cards = getDeck(save);
    if (cards.length >= MAX_DECK) return null;
    card.sort_id = nextSortId(save);
    card.playing_card = cards.reduce((max, entry) => Math.max(max, num(entry.card.playing_card, 0)), 0) + 1;
    card.params = { ...card.params, playing_card: card.playing_card };
    card.facing = 'back';
    card.sprite_facing = 'back';
    save.cardAreas.deck.cards.unshift(card);
    updateDeckSize(save);
    return card;
  }

  // The game keeps the deck limit equal to the number of cards in the run.
  function updateDeckSize(save) {
    const { deck } = save.cardAreas;
    deck.cards.forEach((card, index) => { card.rank = index + 1; });
    deck.config = deck.config || {};
    deck.config.card_limit = getDeck(save).length;
  }

  function addCard(save, suitKey, rankKey) {
    getDeck(save);
    const card = { save_fields: {}, params: {}, debuff: false, base_cost: 1, ability: {} };
    setFace(save, card, suitKey, rankKey);
    setEnhancement(save, card, 'c_base');
    return putInDeck(save, card);
  }

  function duplicateCard(save, card) {
    const copy = clone(card);
    delete copy.ability.forced_selection;
    delete copy.ability.wheel_flipped;
    delete copy.highlighted;
    return putInDeck(save, copy);
  }

  // Returns false instead of emptying the deck, which would end the run.
  function removeCards(save, cards) {
    const gone = new Set(cards);
    if (getDeck(save).every(({ card }) => gone.has(card))) return false;
    for (const area of PLAYING_AREAS) {
      const pile = save.cardAreas[area];
      if (!pile) continue;
      pile.cards = pile.cards.filter((card) => !gone.has(card));
      pile.cards.forEach((card, index) => { card.rank = index + 1; });
    }
    getDeck(save).forEach(({ card }, index) => { card.playing_card = index + 1; });
    updateDeckSize(save);
    return true;
  }

  // ---- View ----

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, label, onClick) {
    const node = el('button', className, text);
    node.type = 'button';
    if (label) node.setAttribute('aria-label', label);
    node.addEventListener('click', onClick);
    return node;
  }

  function sprite(key, edition) {
    const def = JOKERS[key];
    const node = el('span', `save-visual-sprite${edition ? ` is-${edition}` : ''}`);
    node.setAttribute('aria-hidden', 'true');
    if (!def) {
      node.classList.add('is-unknown');
      node.textContent = '?';
      return node;
    }
    const at = ([x, y]) => `${-71 * x}px ${-95 * y}px`;
    const overlay = { foil: 71, holo: 142, polychrome: 213 }[edition];
    const layers = [];
    if (overlay) layers.push(`url(assets/Editions.webp) -${overlay}px 0`);
    if (def.soul) layers.push(`url(assets/Jokers.webp) ${at(def.soul)}`);
    layers.push(`url(assets/Jokers.webp) ${at(def.pos)}`);
    node.style.background = layers.join(', ');
    // Clip the edition overlay to the card art.
    if (overlay) {
      node.style.webkitMask = `url(assets/Jokers.webp) ${at(def.pos)}`;
      node.style.mask = `url(assets/Jokers.webp) ${at(def.pos)}`;
    }
    return node;
  }

  // Layers from top to bottom: edition, seal, suit and rank, enhancement.
  function cardSprite(card) {
    const edition = (card.edition && card.edition.type) || '';
    const node = el('span', `save-visual-sprite${edition ? ` is-${edition}` : ''}`);
    node.setAttribute('aria-hidden', 'true');
    const [suit, rank] = cardKey(card).split('_');
    const enhancement = ENHANCEMENTS[centerOf(card)] || ENHANCEMENTS.c_base;
    const at = ([x, y]) => `${-71 * x}px ${-95 * y}px`;
    const layers = [];
    const overlay = { foil: 71, holo: 142, polychrome: 213 }[edition];
    if (overlay) layers.push(`url(assets/Editions.webp) -${overlay}px 0`);
    if (SEALS[card.seal]) layers.push(`url(assets/Enhancers.webp) ${at(SEALS[card.seal])}`);
    if (SUITS[suit] && RANKS[rank] && centerOf(card) !== 'm_stone') {
      layers.push(`url(assets/8BitDeck.webp) ${at([RANKS[rank].id - 2, SUITS[suit].row])}`);
    }
    layers.push(`url(assets/Enhancers.webp) ${at(enhancement.pos)}`);
    node.style.background = layers.join(', ');
    const shape = `url(assets/Enhancers.webp) ${at(enhancement.pos)}`;
    node.style.webkitMask = shape;
    node.style.mask = shape;
    return node;
  }

  function describeCard(card, area) {
    const parts = [(card.base && card.base.name) || cardKey(card) || 'Unknown card'];
    const center = centerOf(card);
    if (center !== 'c_base') parts.push(ENHANCEMENTS[center] ? ENHANCEMENTS[center].label : center);
    const edition = card.edition && card.edition.type;
    if (edition) parts.push(EDITIONS[edition] ? EDITIONS[edition].label.replace(/ \(.*/, '') : edition);
    if (card.seal) parts.push(`${card.seal} Seal`);
    if (area && area !== 'deck') parts.push(area === 'hand' ? 'in hand' : area === 'play' ? 'in play' : 'discarded');
    return parts.join(', ');
  }

  function titleOf(card) {
    const def = JOKERS[centerOf(card)];
    return def ? def.title : (card.ability && card.ability.name) || card.label || centerOf(card) || 'Unknown Joker';
  }

  function render(container, save, onEdit) {
    let picker = null; // null, or { index } where index is undefined when adding
    let query = '';
    let rarity = '';
    let tab = 'jokers';
    let selected = new Set();

    function commit(change) {
      change();
      onEdit();
      draw();
    }

    function drawPicker() {
      const box = el('section', 'save-visual-picker');
      const heading = picker.index === undefined
        ? 'Add a Joker'
        : `Replace ${titleOf(getJokers(save)[picker.index])}`;
      const head = el('div', 'save-visual-bar');
      head.appendChild(el('h3', 'save-visual-heading', heading));
      head.appendChild(button('save-editor-btn secondary', 'Cancel', '', () => { picker = null; draw(); }));

      const filters = el('div', 'save-visual-filters');
      const search = el('input', 'save-editor-input');
      search.type = 'search';
      search.placeholder = 'Search Jokers by name';
      search.setAttribute('aria-label', 'Search Jokers by name');
      search.value = query;
      const select = el('select', 'save-editor-select');
      select.setAttribute('aria-label', 'Filter by rarity');
      select.add(new Option('All rarities', ''));
      for (const [id, label] of Object.entries(RARITIES)) select.add(new Option(label, id));
      select.value = rarity;
      filters.append(search, select);

      const grid = el('div', 'save-visual-options');
      const empty = el('div', 'save-editor-empty', 'No Jokers match this search.');
      const tiles = Object.entries(JOKERS).map(([key, def]) => {
        const tile = button('save-visual-option', undefined, '', () => commit(() => {
          if (picker.index === undefined) addJoker(save, key);
          else replaceJoker(save, picker.index, key);
          picker = null;
        }));
        tile.append(sprite(key), el('span', 'save-visual-name', def.title), el('span', 'save-visual-rarity', RARITIES[def.rarity]));
        grid.appendChild(tile);
        return { tile, def, text: `${def.title} ${def.name}`.toLowerCase() };
      });

      function filter() {
        const words = query.trim().toLowerCase();
        let shown = 0;
        for (const { tile, def, text } of tiles) {
          tile.hidden = !(text.includes(words) && (!rarity || String(def.rarity) === rarity));
          if (!tile.hidden) shown += 1;
        }
        empty.hidden = shown > 0;
      }
      search.addEventListener('input', () => { query = search.value; filter(); });
      select.addEventListener('change', () => { rarity = select.value; filter(); });
      filter();

      box.append(head, filters, grid, empty);
      container.appendChild(box);
      search.focus();
    }

    function drawCard(card, index, total) {
      const item = el('li', 'save-visual-card');
      const name = titleOf(card);
      const type = (card.edition && card.edition.type) || '';
      item.append(sprite(centerOf(card), type), el('span', 'save-visual-name', name));

      const select = el('select', 'save-editor-select');
      select.setAttribute('aria-label', `Edition for ${name}`);
      select.add(new Option('No edition', ''));
      for (const [id, edition] of Object.entries(EDITIONS)) select.add(new Option(edition.label, id));
      if (type && !EDITIONS[type]) select.add(new Option(type, type));
      select.value = type;
      select.addEventListener('change', () => commit(() => setEdition(save, index, select.value)));
      item.appendChild(select);

      const actions = el('div', 'save-visual-actions');
      const left = button('save-editor-btn', '←', `Move ${name} left`, () => commit(() => moveJoker(save, index, -1)));
      const right = button('save-editor-btn', '→', `Move ${name} right`, () => commit(() => moveJoker(save, index, 1)));
      left.disabled = index === 0;
      right.disabled = index === total - 1;
      actions.append(
        left,
        right,
        button('save-editor-btn', 'Replace', `Replace ${name}`, () => { picker = { index }; draw(); }),
        button('save-editor-btn', 'Remove', `Remove ${name}`, () => commit(() => removeJoker(save, index)))
      );
      item.appendChild(actions);
      return item;
    }

    function drawTabs() {
      const tabs = el('div', 'save-visual-tabs');
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', 'Choose what to edit');
      for (const [id, label] of [['jokers', 'Jokers'], ['deck', 'Deck']]) {
        const node = button('save-editor-btn', label, '', () => { tab = id; picker = null; draw(); });
        node.setAttribute('aria-pressed', String(tab === id));
        tabs.appendChild(node);
      }
      container.appendChild(tabs);
    }

    // One dropdown that shows the shared value of the selected cards and changes them all.
    function drawField(label, cards, options, read, write) {
      const wrap = el('label', 'save-visual-field', label);
      const select = el('select', 'save-editor-select');
      select.disabled = cards.length === 0;
      const values = new Set(cards.map(read));
      const [value] = values;
      if (values.size !== 1) select.add(new Option(cards.length ? 'Mixed' : '-', '__none'));
      for (const [id, text] of options) select.add(new Option(text, id));
      // Keep a modded value visible instead of silently showing the first option.
      if (values.size === 1 && !options.some(([id]) => id === value)) select.add(new Option(value || 'Unknown', value));
      select.value = values.size === 1 ? value : '__none';
      select.addEventListener('change', () => {
        if (select.value === '__none') return;
        commit(() => cards.forEach((card) => write(card, select.value)));
        const again = container.querySelector(`[data-field="${label}"]`);
        if (again) again.focus();
      });
      select.dataset.field = label;
      wrap.appendChild(select);
      return wrap;
    }

    function drawDeck() {
      const deck = getDeck(save);
      if (deck.length === 0) {
        container.appendChild(el('p', 'save-editor-empty', 'No playing cards were found in this save.'));
        return;
      }
      const chosen = deck.map((entry) => entry.card).filter((card) => selected.has(card));

      const bar = el('div', 'save-visual-bar');
      bar.appendChild(el('h3', 'save-visual-heading', `Deck ${deck.length} cards, ${chosen.length} selected`));
      const all = button('save-editor-btn secondary', chosen.length ? 'Clear selection' : 'Select all', '', () => {
        selected = new Set(chosen.length ? [] : deck.map((entry) => entry.card));
        draw();
      });
      const add = button('save-editor-btn', 'Add card', '', () => commit(() => {
        selected = new Set([addCard(save, 'S', 'A')]);
      }));
      add.disabled = deck.length >= MAX_DECK;
      const duplicate = button('save-editor-btn', 'Duplicate', '', () => commit(() => {
        selected = new Set(chosen.map((card) => duplicateCard(save, card)).filter(Boolean));
      }));
      duplicate.disabled = chosen.length === 0 || deck.length + chosen.length > MAX_DECK;
      const remove = button('save-editor-btn', 'Remove', '', () => commit(() => {
        removeCards(save, chosen);
        selected = new Set();
      }));
      remove.disabled = chosen.length === 0 || chosen.length === deck.length;
      bar.append(all, duplicate, remove, add);
      container.appendChild(bar);

      const tools = el('div', 'save-visual-tools');
      const face = (card) => cardKey(card).split('_');
      tools.append(
        drawField('Rank', chosen, RANK_ORDER.map((id) => [id, RANKS[id].name]),
          (card) => face(card)[1] || '', (card, rank) => setFace(save, card, SUITS[face(card)[0]] ? face(card)[0] : 'S', rank)),
        drawField('Suit', chosen, Object.entries(SUITS).map(([id, suit]) => [id, suit.name]),
          (card) => face(card)[0], (card, suit) => setFace(save, card, suit, RANKS[face(card)[1]] ? face(card)[1] : 'A')),
        drawField('Enhancement', chosen, Object.entries(ENHANCEMENTS).map(([id, def]) => [id, id === 'c_base' ? 'None' : def.label]),
          centerOf, (card, key) => setEnhancement(save, card, key)),
        drawField('Edition', chosen, [['', 'None'], ...CARD_EDITIONS.map((id) => [id, EDITIONS[id].label])],
          (card) => (card.edition && card.edition.type) || '', (card, type) => setCardEdition(save, card, type)),
        drawField('Seal', chosen, [['', 'None'], ...Object.keys(SEALS).map((id) => [id, id])],
          (card) => card.seal || '', setSeal)
      );
      container.appendChild(tools);

      container.appendChild(el('p', 'save-visual-hint', chosen.length === deck.length
        ? 'A run needs at least one card, so you cannot remove the whole deck.'
        : 'Click cards to select them, or a suit name to select the whole suit. Changes apply to every selected card.'));

      const groups = [...Object.entries(SUITS).map(([id, suit]) => [id, suit.name]), ['', 'Other']];
      for (const [id, name] of groups) {
        const cards = deck.filter(({ card }) => {
          const suit = face(card)[0];
          return id ? suit === id : !SUITS[suit];
        }).sort((a, b) => RANK_ORDER.indexOf(face(a.card)[1]) - RANK_ORDER.indexOf(face(b.card)[1]));
        if (cards.length === 0) continue;
        const isWhole = cards.every(({ card }) => selected.has(card));
        const head = button('save-visual-suit', `${name} ${cards.length}`, '', () => {
          for (const { card } of cards) {
            if (isWhole) selected.delete(card);
            else selected.add(card);
          }
          draw();
        });
        head.setAttribute('aria-pressed', String(isWhole));
        const row = el('div', 'save-visual-deck');
        for (const { card, area } of cards) {
          const text = describeCard(card, area);
          const tile = button('save-visual-tile', undefined, text, () => {
            if (selected.has(card)) selected.delete(card);
            else selected.add(card);
            const index = [...container.querySelectorAll('.save-visual-tile')].indexOf(tile);
            draw();
            container.querySelectorAll('.save-visual-tile')[index].focus({ preventScroll: true });
          });
          tile.title = text;
          tile.setAttribute('aria-pressed', String(selected.has(card)));
          tile.appendChild(cardSprite(card));
          row.appendChild(tile);
        }
        container.append(head, row);
      }
    }

    function draw() {
      container.textContent = '';
      if (!isRunSave(save)) {
        container.appendChild(el('p', 'save-editor-empty',
          'The visual editor needs a run in progress: open save.jkr from your profile folder (1, 2 or 3). For this file, use the classic editor.'));
        return;
      }
      drawTabs();
      if (tab === 'deck') {
        drawDeck();
        return;
      }
      if (picker) {
        drawPicker();
        return;
      }

      const cards = getJokers(save);
      const slots = getSlots(save);
      const bar = el('div', 'save-visual-bar');
      bar.appendChild(el('h3', 'save-visual-heading', `Jokers ${cards.length} / ${slots}`));
      const slotLabel = el('label', 'save-visual-slots', 'Joker slots');
      const slotInput = el('input', 'save-editor-input');
      slotInput.type = 'number';
      slotInput.min = '0';
      slotInput.max = '999';
      slotInput.value = String(slots);
      slotInput.addEventListener('change', () => {
        const value = Number(slotInput.value);
        if (slotInput.value.trim() === '' || !Number.isFinite(value)) {
          slotInput.value = String(slots);
          return;
        }
        commit(() => setSlots(save, value));
      });
      slotLabel.appendChild(slotInput);
      bar.append(slotLabel, button('save-editor-btn', 'Add Joker', '', () => { picker = {}; draw(); }));
      container.appendChild(bar);

      if (cards.length > slots) {
        container.appendChild(el('p', 'save-visual-warning',
          `You have more Jokers than slots. Raise Joker slots to ${cards.length} if you still want to buy Jokers in the shop.`));
      }
      if (cards.length === 0) {
        container.appendChild(el('p', 'save-editor-empty', 'This run has no Jokers yet. Add your first one.'));
        return;
      }
      const list = el('ul', 'save-visual-list');
      cards.forEach((card, index) => list.appendChild(drawCard(card, index, cards.length)));
      container.appendChild(list);
    }

    draw();
  }

  window.BalatroSaveVisual = {
    isRunSave, getJokers, getSlots, setSlots, addJoker, removeJoker, replaceJoker, moveJoker, setEdition,
    getDeck, setFace, setEnhancement, setCardEdition, setSeal, addCard, duplicateCard, removeCards, render,
  };
})();
