// Turns a Balatro run save into a calculator link: Jokers with their current values,
// the cards in hand, hand levels, and the deck, blind and vouchers that change scoring.
// The bit layout is the one parseHand() in hand-url.js reads.
(function () {
  const JOKERS = window.BALATRO_SAVE_JOKERS || {};
  const HANDS = [
    'Flush Five', 'Flush House', 'Five of a Kind', 'Straight Flush', 'Four of a Kind', 'Full House',
    'Flush', 'Straight', 'Three of a Kind', 'Two Pair', 'Pair', 'High Card',
  ];
  const SUITS = ['Hearts', 'Clubs', 'Diamonds', 'Spades'];
  const PLAYING_AREAS = ['deck', 'hand', 'discard', 'play'];
  const EDITIONS = { foil: 0, holo: 1, polychrome: 2 };
  const DISABLED = 3;
  const ENHANCEMENTS = {
    m_lucky: 1, m_glass: 2, m_bonus: 3, m_mult: 4, m_steel: 5, m_stone: 6, m_wild: 7,
  };

  const num = (value, fallback = 0) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
  const list = (area) => Object.values((area && area.cards) || {}).filter(Boolean);
  const centerOf = (card) => (card.save_fields && card.save_fields.center) || '';
  const suitIndex = (picked) => Math.max(0, SUITS.indexOf(picked && picked.suit));
  const rankIndex = (picked) => Math.max(0, num(picked && picked.id, 14) - 2);

  // What the calculator calls a Joker's "value", from what the game stores on the card or the run.
  // `x(step)` counts the steps in the stored XMult, `run` holds the counts shared by several Jokers.
  const VALUES = {
    j_stone: ({ run }) => run.enhanced('m_stone'),
    j_steel_joker: ({ run }) => run.enhanced('m_steel'),
    j_cloud_9: ({ run }) => run.deck.filter((card) => centerOf(card) !== 'm_stone' && card.base && card.base.id === 9).length,
    j_drivers_license: ({ run }) => run.deck.filter((card) => centerOf(card).startsWith('m_')).length,
    j_erosion: ({ run }) => Math.max(0, num(run.game.starting_deck_size, 52) - run.deck.length),
    j_blue_joker: ({ run }) => run.pile - 52,
    j_acrobat: ({ run }) => (run.lastHand ? 1 : 0),
    j_dusk: ({ run }) => (run.lastHand ? 1 : 0),
    j_banner: ({ run }) => run.discards,
    j_mystic_summit: ({ run }) => (run.discards === 0 ? 1 : 0),
    // The game multiplies on the sixth hand after buying it, before that hand is counted.
    j_loyalty_card: ({ run, ability }) => {
      const hands = num(run.game.hands_played) - num(ability.hands_played_at_create);
      return (((5 - hands) % 6) + 6) % 6;
    },
    j_stencil: ({ run }) => run.stencil - 1,
    j_ceremonial: ({ ability }) => num(ability.mult),
    j_fortune_teller: ({ run }) => num(run.game.consumeable_usage_total && run.game.consumeable_usage_total.tarot),
    j_ride_the_bus: ({ ability }) => num(ability.mult),
    j_green_joker: ({ ability }) => num(ability.mult),
    j_red_card: ({ ability }) => num(ability.mult) / 3,
    j_flash: ({ ability }) => num(ability.mult) / 2,
    j_trousers: ({ ability }) => num(ability.mult) / 2,
    j_popcorn: ({ ability }) => (20 - num(ability.mult, 20)) / 4,
    j_wee: ({ extra }) => num(extra.chips) / 8,
    j_runner: ({ extra }) => num(extra.chips) / 15,
    j_square: ({ extra }) => num(extra.chips) / 4,
    j_castle: ({ extra }) => num(extra.chips) / 3,
    j_ice_cream: ({ extra }) => (100 - num(extra.chips, 100)) / 5,
    j_glass: ({ x }) => x(0.75),
    j_hit_the_road: ({ x }) => x(0.5),
    j_madness: ({ x }) => x(0.5),
    j_constellation: ({ x }) => x(0.1),
    j_vampire: ({ x }) => x(0.1),
    j_obelisk: ({ x }) => x(0.2),
    j_hologram: ({ x }) => x(0.25),
    j_lucky_cat: ({ x }) => x(0.25),
    j_campfire: ({ x }) => x(0.25),
    j_ramen: ({ ability }) => (2 - num(ability.x_mult, 2)) * 100,
    j_throwback: ({ run }) => num(run.game.skips),
    j_yorick: ({ ability }) => num(ability.x_mult, 1),
    j_caino: ({ ability }) => num(ability.caino_xmult, 1) - 1,
    j_idol: ({ run }) => rankIndex(run.round.idol_card) * 4 + suitIndex(run.round.idol_card),
    j_mail: ({ run }) => rankIndex(run.round.mail_card),
    j_ancient: ({ run }) => suitIndex(run.round.ancient_card),
    j_todo_list: ({ ability }) => 11 - Math.max(0, HANDS.indexOf(ability.to_do_poker_hand || 'High Card')),
    j_bull: ({ run }) => run.dollars,
    j_bootstraps: ({ run }) => Math.floor(run.dollars / 5),
    j_satellite: ({ run }) => Object.values(run.game.consumeable_usage || {}).filter((used) => used && used.set === 'Planet').length,
    j_invisible: ({ ability }) => num(ability.invis_rounds),
    j_selzer: ({ ability }) => 10 - num(ability.extra, 10),
    j_rocket: ({ extra }) => (num(extra.dollars, 1) - 1) / 2,
    j_turtle_bean: ({ extra }) => 5 - num(extra.h_size, 5),
  };

  function readRun(save) {
    const game = save.GAME;
    const areas = save.cardAreas;
    const round = game.current_round || {};
    const resets = game.round_resets || {};
    const deck = PLAYING_AREAS.flatMap((area) => list(areas[area])).filter((card) => card.playing_card);
    const jokers = list(areas.jokers);
    // Between rounds the counters still show the last one, so use what the next round starts with.
    const playing = list(areas.hand).length > 0;
    const hands = playing ? num(round.hands_left, 4) : num(resets.hands, 4);
    const slots = num(areas.jokers.config.card_limit, 5);
    return {
      game,
      round,
      deck,
      pile: playing ? list(areas.deck).length : deck.length,
      lastHand: hands <= 1,
      discards: Math.max(0, playing ? num(round.discards_left, 3) : num(resets.discards, 3)),
      dollars: Math.max(0, num(game.dollars)),
      stencil: slots - jokers.length + jokers.filter((card) => centerOf(card) === 'j_stencil').length,
      enhanced: (key) => deck.filter((card) => centerOf(card) === key).length,
    };
  }

  function jokerValue(run, card) {
    const read = VALUES[centerOf(card)];
    if (!read) return 0;
    const ability = card.ability || {};
    const extra = ability.extra && typeof ability.extra === 'object' ? ability.extra : {};
    const value = Math.round(read({ run, ability, extra, x: (step) => (num(ability.x_mult, 1) - 1) / step }));
    return Math.max(-32767, Math.min(32767, value));
  }

  function encode(bits) {
    const bytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      bytes.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2));
    }
    return btoa(String.fromCharCode(...bytes)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  }

  // Returns the link and `notes`: things in the save the calculator cannot represent.
  function build(save) {
    const run = readRun(save);
    const { game } = run;
    const blind = save.BLIND || {};
    const bits = [];
    const gold = [];
    const notes = [];
    const push = (value, size) => { for (let i = 0; i < size; i += 1) bits.push(Math.floor(value / 2 ** i) % 2); };
    const count = (value) => Math.max(0, Math.min(65535, Math.round(num(value))));
    const pushEdition = (card) => {
      const type = card.debuff ? DISABLED : EDITIONS[card.edition && card.edition.type];
      push(type === undefined ? 0 : 1, 1);
      if (type !== undefined) push(type, 2);
    };

    const jokers = list(save.cardAreas.jokers);
    const known = jokers.filter((card) => JOKERS[centerOf(card)]);
    if (known.length < jokers.length) notes.push(`${jokers.length - known.length} modded Joker(s) left out`);
    push(known.length, 16);
    for (const card of known) {
      // The art position in the site's sprite sheet doubles as the calculator's Joker id.
      const [column, row] = JOKERS[centerOf(card)].pos;
      push(row, 4);
      push(column, 4);
      pushEdition(card);
      const value = jokerValue(run, card);
      push(value === 0 ? 0 : 1, 1);
      if (value !== 0) {
        push(value < 0 ? 1 : 0, 1);
        push(Math.abs(value), 15);
      }
      push(1, 1);
      push(count(card.sell_cost), 16);
    }

    const cards = list(save.cardAreas.hand).filter((card) => card.base && SUITS.includes(card.base.suit) && num(card.base.id) >= 2);
    push(cards.length, 16);
    push(0, 3); // none picked yet: the calculator finds the best hand
    for (const card of cards) {
      push(suitIndex(card.base), 2);
      push(rankIndex(card.base), 4);
      pushEdition(card);
      push(ENHANCEMENTS[centerOf(card)] || 0, 3);
      push(card.seal === 'Red' ? 1 : 0, 1);
      gold.push(centerOf(card) === 'm_gold' ? 1 : 0, card.seal === 'Gold' ? 1 : 0);
    }
    if (cards.some((card) => num(card.ability && card.ability.perma_bonus) > 0)) {
      notes.push('extra chips from Hiker are not counted');
    }
    if (cards.length === 0) notes.push('no cards in hand in this save, so add the cards you want to play');

    const isFlint = blind.name === 'The Flint' && !blind.disabled;
    const isEye = blind.name === 'The Eye' && !blind.disabled;
    push(isFlint ? 1 : 0, 1);
    push(((save.BACK && save.BACK.key) === 'b_plasma' || (save.BACK && save.BACK.name) === 'Plasma Deck') ? 1 : 0, 1);

    const hands = HANDS.map((name) => (game.hands && game.hands[name]) || {});
    for (const hand of hands) {
      const level = count(num(hand.level, 1));
      push(level === 1 ? 0 : 1, 1);
      if (level !== 1) push(level, 16);
    }

    const observatory = Boolean(game.used_vouchers && game.used_vouchers.v_observatory);
    push(observatory ? 1 : 0, 1);
    if (observatory) {
      const held = list(save.cardAreas.consumeables)
        .filter((card) => !card.debuff)
        .map((card) => card.ability && card.ability.consumeable && card.ability.consumeable.hand_type);
      for (const name of HANDS) {
        const planets = held.filter((type) => type === name).length;
        push(planets ? 1 : 0, 1);
        if (planets) push(planets, 16);
      }
    }

    push(1, 1);
    for (const hand of hands) {
      push(num(hand.played_this_round) > 0 ? 1 : 0, 1);
      const played = count(hand.played);
      push(played ? 1 : 0, 1);
      if (played) push(played, 16);
    }

    const params = [`h=${encode(bits)}`];
    if (gold.includes(1)) params.push(`g=${encode(gold)}`);
    if (cards.length) params.push('best=1');
    if (isEye) params.push('eye=1');
    return { url: `/?${params.join('&')}`, jokers: known.length, cards: cards.length, notes };
  }

  window.BalatroSaveToCalculator = { build };
})();
