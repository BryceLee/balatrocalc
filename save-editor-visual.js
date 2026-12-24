// Visual Joker editor for run saves. The model half mirrors how Balatro 1.0.1o itself
// adds and removes Jokers (Card:set_ability, set_cost, add_to_deck, remove_from_deck),
// because the game does not re-apply those effects when it loads a save.
(function () {
  const JOKERS = window.BALATRO_SAVE_JOKERS || {};
  const EDITIONS = {
    foil: { label: 'Foil', cost: 2, data: { chips: 50, foil: true, type: 'foil' } },
    holo: { label: 'Holographic', cost: 3, data: { mult: 10, holo: true, type: 'holo' } },
    polychrome: { label: 'Polychrome', cost: 5, data: { x_mult: 1.5, polychrome: true, type: 'polychrome' } },
    negative: { label: 'Negative (+1 slot)', cost: 5, data: { negative: true, type: 'negative' } },
  };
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

  function buildAbility(save, key) {
    const def = JOKERS[key];
    const config = def.config;
    const ability = {
      name: def.name,
      set: 'Joker',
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
      order: def.order,
      perma_bonus: 0,
      bonus: config.bonus || 0,
      hands_played_at_create: num(save.GAME.hands_played, 0),
    };
    if (def.effect !== null) ability.effect = def.effect;
    if (config.extra !== undefined) ability.extra = clone(config.extra);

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
    if (overlay) layers.push(`url(assets/Editions.png) -${overlay}px 0`);
    if (def.soul) layers.push(`url(assets/Jokers.png) ${at(def.soul)}`);
    layers.push(`url(assets/Jokers.png) ${at(def.pos)}`);
    node.style.background = layers.join(', ');
    // Clip the edition overlay to the card art.
    if (overlay) {
      node.style.webkitMask = `url(assets/Jokers.png) ${at(def.pos)}`;
      node.style.mask = `url(assets/Jokers.png) ${at(def.pos)}`;
    }
    return node;
  }

  function titleOf(card) {
    const def = JOKERS[centerOf(card)];
    return def ? def.title : (card.ability && card.ability.name) || card.label || centerOf(card) || 'Unknown Joker';
  }

  function render(container, save, onEdit) {
    let picker = null; // null, or { index } where index is undefined when adding
    let query = '';
    let rarity = '';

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

    function draw() {
      container.textContent = '';
      if (!isRunSave(save)) {
        container.appendChild(el('p', 'save-editor-empty',
          'The visual editor needs a run in progress: open save.jkr from your profile folder (1, 2 or 3). For this file, use the classic editor.'));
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
    isRunSave, getJokers, getSlots, setSlots, addJoker, removeJoker, replaceJoker, moveJoker, setEdition, render,
  };
})();
