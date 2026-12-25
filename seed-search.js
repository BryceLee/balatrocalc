// Finds seeds whose first antes contain given Jokers. This is the Joker part of the seed analyzer's
// engine (blueprint/src/modules/balatrots/Game.ts, Balatro 1.0.1o), rewritten to test hundreds of
// thousands of seeds per second. tests/seed-finder.test.mjs compares it with that engine's results.
//
// Used by seed-search-worker.js, seed-finder.js and the tests.
(function (root) {
  // Pools in the game's order: common, uncommon, rare, legendary. The order decides the result.
  const POOLS = [
    ['Joker', 'Greedy Joker', 'Lusty Joker', 'Wrathful Joker', 'Gluttonous Joker', 'Jolly Joker', 'Zany Joker', 'Mad Joker',
      'Crazy Joker', 'Droll Joker', 'Sly Joker', 'Wily Joker', 'Clever Joker', 'Devious Joker', 'Crafty Joker', 'Half Joker',
      'Credit Card', 'Banner', 'Mystic Summit', '8 Ball', 'Misprint', 'Raised Fist', 'Chaos the Clown', 'Scary Face', 'Abstract Joker',
      'Delayed Gratification', 'Gros Michel', 'Even Steven', 'Odd Todd', 'Scholar', 'Business Card', 'Supernova', 'Ride the Bus', 'Egg',
      'Runner', 'Ice Cream', 'Splash', 'Blue Joker', 'Faceless Joker', 'Green Joker', 'Superposition', 'To Do List', 'Cavendish',
      'Red Card', 'Square Joker', 'Riff-raff', 'Photograph', 'Reserved Parking', 'Mail In Rebate', 'Hallucination', 'Fortune Teller',
      'Juggler', 'Drunkard', 'Golden Joker', 'Popcorn', 'Walkie Talkie', 'Smiley Face', 'Golden Ticket', 'Swashbuckler', 'Hanging Chad',
      'Shoot the Moon'],
    ['Joker Stencil', 'Four Fingers', 'Mime', 'Ceremonial Dagger', 'Marble Joker', 'Loyalty Card', 'Dusk', 'Fibonacci', 'Steel Joker',
      'Hack', 'Pareidolia', 'Space Joker', 'Burglar', 'Blackboard', 'Sixth Sense', 'Constellation', 'Hiker', 'Card Sharp', 'Madness',
      'Seance', 'Vampire', 'Shortcut', 'Hologram', 'Cloud 9', 'Rocket', 'Midas Mask', 'Luchador', 'Gift Card', 'Turtle Bean', 'Erosion',
      'To the Moon', 'Stone Joker', 'Lucky Cat', 'Bull', 'Diet Cola', 'Trading Card', 'Flash Card', 'Spare Trousers', 'Ramen',
      'Seltzer', 'Castle', 'Mr. Bones', 'Acrobat', 'Sock and Buskin', 'Troubadour', 'Certificate', 'Smeared Joker', 'Throwback',
      'Rough Gem', 'Bloodstone', 'Arrowhead', 'Onyx Agate', 'Glass Joker', 'Showman', 'Flower Pot', 'Merry Andy', 'Oops! All 6s',
      'The Idol', 'Seeing Double', 'Matador', 'Satellite', 'Cartomancer', 'Astronomer', 'Bootstraps'],
    ['DNA', 'Vagabond', 'Baron', 'Obelisk', 'Baseball Card', 'Ancient Joker', 'Campfire', 'Blueprint', 'Wee Joker', 'Hit the Road',
      'The Duo', 'The Trio', 'The Family', 'The Order', 'The Tribe', 'Stuntman', 'Invisible Joker', 'Brainstorm', 'Drivers License',
      'Burnt Joker'],
    ['Canio', 'Triboulet', 'Yorick', 'Chicot', 'Perkeo'],
  ];
  // Only offered once the run has a matching card or Gros Michel is gone, so a seed cannot promise them.
  const CONDITIONAL = ['Stone Joker', 'Steel Joker', 'Glass Joker', 'Golden Ticket', 'Lucky Cat', 'Cavendish'];
  const LEGENDARY = 3;

  // name, weight, kind, cards
  const PACKS = [
    ['Arcana Pack', 4, 'arcana', 3], ['Jumbo Arcana Pack', 2, 'arcana', 5], ['Mega Arcana Pack', 0.5, 'arcana', 5],
    ['Celestial Pack', 4, '', 3], ['Jumbo Celestial Pack', 2, '', 5], ['Mega Celestial Pack', 0.5, '', 5],
    ['Standard Pack', 4, '', 3], ['Jumbo Standard Pack', 2, '', 5], ['Mega Standard Pack', 0.5, '', 5],
    ['Buffoon Pack', 1.2, 'buffoon', 2], ['Jumbo Buffoon Pack', 0.6, 'buffoon', 4], ['Mega Buffoon Pack', 0.15, 'buffoon', 4],
    ['Spectral Pack', 0.6, 'spectral', 2], ['Jumbo Spectral Pack', 0.3, 'spectral', 4], ['Mega Spectral Pack', 0.07, 'spectral', 4],
  ];
  const PACK_WEIGHT = 22.42;

  // Tarot, Planet and Spectral rates next to 20 for Jokers, and cards per shop.
  const DECKS = {
    'Red Deck': {}, 'Blue Deck': {}, 'Yellow Deck': {}, 'Green Deck': {}, 'Black Deck': {}, 'Magic Deck': {}, 'Nebula Deck': {},
    'Ghost Deck': { spectral: 2 }, 'Abandoned Deck': {}, 'Checkered Deck': {},
    'Zodiac Deck': { tarot: 9.6, planet: 9.6, slots: 3 }, 'Painted Deck': {}, 'Anaglyph Deck': {}, 'Plasma Deck': {}, 'Erratic Deck': {},
  };

  // ---- random numbers -----------------------------------------------------------------------
  const buffer = new DataView(new ArrayBuffer(8));
  const hi = new Uint32Array(4);
  const lo = new Uint32Array(4);

  // One value of LuaJIT's generator (four 64-bit xorshifts) after seeding with `seed`, in [0, 1).
  // Written with 32-bit halves because BigInt is about a hundred times slower.
  function luaRandom(seed) {
    let d = seed;
    for (let i = 0; i < 4; i += 1) {
      d = d * Math.PI + Math.E;
      buffer.setFloat64(0, d);
      hi[i] = buffer.getUint32(0);
      lo[i] = buffer.getUint32(4);
    }
    let h0 = hi[0], l0 = lo[0], h1 = hi[1], l1 = lo[1], h2 = hi[2], l2 = lo[2], h3 = hi[3], l3 = lo[3];
    for (let n = 0; n < 11; n += 1) {
      let a, b;
      // z = ((z << 31 ^ z) >>> 45) ^ ((z & ~1) << 18)
      a = ((h0 << 31) | (l0 >>> 1)) ^ h0;
      b = l0 & 0xfffffffe;
      h0 = ((h0 << 18) | (b >>> 14)) >>> 0;
      l0 = ((a >>> 13) ^ (b << 18)) >>> 0;
      // z = ((z << 19 ^ z) >>> 30) ^ ((z & ~63) << 28)
      a = ((h1 << 19) | (l1 >>> 13)) ^ h1;
      b = (l1 << 19) ^ l1;
      const m1 = l1 & 0xffffffc0;
      l1 = (((b >>> 30) | (a << 2)) ^ (m1 << 28)) >>> 0;
      h1 = ((a >>> 30) ^ ((h1 << 28) | (m1 >>> 4))) >>> 0;
      // z = ((z << 24 ^ z) >>> 48) ^ ((z & ~511) << 7)
      a = ((h2 << 24) | (l2 >>> 8)) ^ h2;
      b = l2 & 0xfffffe00;
      h2 = ((h2 << 7) | (b >>> 25)) >>> 0;
      l2 = ((a >>> 16) ^ (b << 7)) >>> 0;
      // z = ((z << 21 ^ z) >>> 39) ^ ((z & ~131071) << 8)
      a = ((h3 << 21) | (l3 >>> 11)) ^ h3;
      b = l3 & 0xfffe0000;
      h3 = ((h3 << 8) | (b >>> 24)) >>> 0;
      l3 = ((a >>> 7) ^ (b << 8)) >>> 0;
    }
    return (((h0 ^ h1 ^ h2 ^ h3) & 0xfffff) * 4294967296 + ((l0 ^ l1 ^ l2 ^ l3) >>> 0)) / 4503599627370496;
  }

  function round13(x) {
    const tentative = Math.floor(x * 1e13) / 1e13;
    if (tentative !== x && tentative !== x + (1 > x ? Number.EPSILON : -Number.EPSILON) && (((x * 8192) % 1) * 1220703125) % 1 >= 0.5) {
      return (Math.floor(x * 1e13) + 1) / 1e13;
    }
    return tentative;
  }

  // Each named queue of the game ("rarity1sho", "Joker3sho1", ...) keeps its own state per seed.
  const queues = [];
  const queueIds = new Map();
  let state = new Float64Array(64);
  let owner = new Float64Array(64);
  function queue(name) {
    let id = queueIds.get(name);
    if (id === undefined) {
      id = queues.length;
      queueIds.set(name, id);
      queues.push([...name].map((c) => c.charCodeAt(0)));
      if (id >= state.length) {
        const grow = (old) => { const next = new Float64Array(old.length * 2); next.set(old); return next; };
        state = grow(state);
        owner = grow(owner);
      }
    }
    return id;
  }

  const seedCodes = [];
  let seedHash = 0;
  let serial = 0;
  function useSeed(seed) {
    serial += 1;
    seedCodes.length = seed.length;
    let num = 1;
    for (let i = seed.length; i > 0; i -= 1) {
      seedCodes[i - 1] = seed.charCodeAt(i - 1);
      num = ((1.1239285023 / num) * seedCodes[i - 1] * Math.PI + Math.PI * i) % 1;
    }
    seedHash = num;
  }

  function next(id) {
    if (owner[id] !== serial) {
      const name = queues[id];
      let num = 1;
      for (let i = seedCodes.length; i > 0; i -= 1) num = ((1.1239285023 / num) * seedCodes[i - 1] * Math.PI + Math.PI * (i + name.length)) % 1;
      for (let i = name.length; i > 0; i -= 1) num = ((1.1239285023 / num) * name[i - 1] * Math.PI + Math.PI * i) % 1;
      state[id] = num;
      owner[id] = serial;
    }
    state[id] = round13((state[id] * 1.72431234 + 2.134453429141) % 1);
    return luaRandom((state[id] + seedHash) / 2);
  }

  // ---- shops and packs ----------------------------------------------------------------------
  function pick(pool, name, blocked) {
    const list = POOLS[pool];
    let joker = list[Math.floor(next(queue(name)) * list.length)];
    for (let n = 2; blocked.has(joker) && n <= 1000; n += 1) joker = list[Math.floor(next(queue(`${name}_resample${n}`)) * list.length)];
    return joker;
  }

  const conditional = new Set(CONDITIONAL);
  const rarityOf = (roll) => (roll > 0.95 ? 2 : roll > 0.7 ? 1 : 0);

  // The Jokers of one ante before anything is bought, in order. `wanted` limits the work to the
  // rarities that matter; `visit(joker, place, index, pack, earlier)` is called for each. Packs of one
  // kind share a queue, so a pack only holds this after the `earlier` ones of its kind were opened.
  // Ante 1 has two shops before its boss is beaten, later antes three.
  function scanAnte(ante, options, wanted, visit) {
    const { tarot = 4, planet = 4, spectral = 0, slots = 2 } = DECKS[options.deck] || {};
    const shops = ante === 1 ? 2 : 3;
    const cards = shops * slots * (1 + (options.rerolls || 0));
    const total = 20 + tarot + planet + spectral;
    if (wanted[0] || wanted[1] || wanted[2]) {
      const type = queue(`cdt${ante}`);
      const rarity = queue(`rarity${ante}sho`);
      for (let i = 0; i < cards; i += 1) {
        if (next(type) * total >= 20) continue;
        const pool = rarityOf(next(rarity));
        if (wanted[pool]) visit(pick(pool, `Joker${pool + 1}sho${ante}`, conditional), 'shop', i, '', 0);
      }
    }
    const packQueue = queue(`shop_pack${ante}`);
    const opened = { arcana: 0, buffoon: 0, spectral: 0, '': 0 };
    for (let p = 0; p < shops * 2; p += 1) {
      let pack = PACKS[9]; // the first pack of a run is always a Buffoon Pack
      if (ante > 1 || p > 0) {
        const poll = next(packQueue) * PACK_WEIGHT;
        let weight = 0;
        let i = 0;
        while (weight < poll && i < PACKS.length) { weight += PACKS[i][1]; i += 1; }
        pack = PACKS[Math.max(0, i - 1)];
      }
      const earlier = opened[pack[2]];
      opened[pack[2]] += 1;
      if (pack[2] === 'buffoon' && (wanted[0] || wanted[1] || wanted[2])) {
        const blocked = new Set(conditional);
        for (let i = 0; i < pack[3]; i += 1) {
          const pool = rarityOf(next(queue(`rarity${ante}buf`)));
          if (!wanted[pool]) continue;
          const joker = pick(pool, `Joker${pool + 1}buf${ante}`, blocked);
          blocked.add(joker);
          visit(joker, 'pack', p, pack[0], earlier);
        }
      } else if (wanted[LEGENDARY] && (pack[2] === 'arcana' || pack[2] === 'spectral')) {
        let soul = false;
        let hole = false;
        const roll = queue(pack[2] === 'arcana' ? `soul_Tarot${ante}` : `soul_Spectral${ante}`);
        for (let i = 0; i < pack[3]; i += 1) {
          const foundSoul = !soul && next(roll) > 0.997;
          const foundHole = pack[2] === 'spectral' && !hole && next(roll) > 0.997;
          if (foundHole) hole = true; // The Black Hole replaces a Soul rolled for the same card
          else if (foundSoul) { soul = true; visit(null, 'soul', p, pack[0], earlier); }
        }
      }
    }
  }

  // options: { jokers: [names], ante: last ante to look at, rerolls: per shop, deck }.
  // Returns one entry per Joker when a player can get all of them from this seed, else null.
  function check(seed, options) {
    useSeed(seed);
    const { jokers } = options;
    const slots = (DECKS[options.deck] || {}).slots || 2;
    const wanted = [false, false, false, false];
    for (const joker of jokers) wanted[POOLS.findIndex((pool) => pool.includes(joker))] = true;
    const found = new Map();
    let souls = 0;
    for (let ante = 1; ante <= options.ante && found.size < jokers.length; ante += 1) {
      const shops = ante === 1 ? 2 : 3;
      const taken = {};
      scanAnte(ante, options, wanted, (joker, place, index, pack, earlier) => {
        let name = joker;
        if (place === 'soul') {
          // Every Soul used gives the next Legendary Joker of one queue shared by all antes.
          name = pick(LEGENDARY, 'Joker4', conditional);
          souls += 1;
        }
        if (!jokers.includes(name) || found.has(name)) return;
        if (place === 'pack') {
          // Only a Mega pack lets you keep two cards.
          if ((taken[index] || 0) >= (pack.startsWith('Mega') ? 2 : 1)) return;
          taken[index] = (taken[index] || 0) + 1;
        }
        found.set(name, {
          joker: name, ante, place, pack, earlier,
          card: place === 'shop' ? index + 1 : 0,
          rerolls: place === 'shop' ? Math.max(0, Math.floor(index / slots) - shops + 1) : 0,
          shop: place === 'shop' ? 0 : Math.floor(index / 2) + 1,
          souls: place === 'soul' ? souls : 0,
        });
      });
    }
    return found.size === jokers.length ? jokers.map((joker) => found.get(joker)) : null;
  }

  // Random seeds the way the game writes them: 1-9 and A-Z without O.
  const LETTERS = '123456789ABCDEFGHIJKLMNPQRSTUVWXYZ';
  function randomSeed(random = Math.random) {
    let seed = '';
    for (let i = 0; i < 8; i += 1) seed += LETTERS[Math.floor(random() * LETTERS.length)];
    return seed;
  }

  root.SeedSearch = { POOLS, CONDITIONAL, DECKS, check, randomSeed, scanAnte, useSeed, luaRandom };
})(typeof self !== 'undefined' ? self : globalThis);
