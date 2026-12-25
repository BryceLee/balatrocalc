// "Find seeds by Joker" on /balatro-seeds. Searches run in the visitor's browser (seed-search-worker.js).
// Free: single-Joker searches show one seed code each, three codes a day. Seed Pro: every code, combos too.
// Anyone can run any search; results without Seed Pro show where the Jokers are and hide the seed code.
(function () {
  const root = document.getElementById('seedFinderTool');
  if (!root || !window.SeedSearch || typeof Worker === 'undefined') return;

  const FREE_CODES_PER_DAY = 3;
  const MAX_RESULTS = 10;
  const SECONDS = 45;
  const USAGE_KEY = 'bc_finder_daily';
  const LAST_KEY = 'bc_finder_last';
  const { POOLS, CONDITIONAL, DECKS } = window.SeedSearch;
  const RARITIES = ['Common', 'Uncommon', 'Rare', 'Legendary'];

  const form = root.querySelector('form');
  const pickers = [...form.querySelectorAll('[data-finder-joker]')];
  const button = form.querySelector('[data-finder-start]');
  const status = root.querySelector('[data-finder-status]');
  const list = root.querySelector('[data-finder-results]');
  const output = root.querySelector('[data-finder-output]');
  const upsell = root.querySelector('[data-finder-upsell]');
  const upsellText = root.querySelector('[data-finder-upsell-text]');

  let workers = [];
  let search = null; // { query, results: [{ seed, places, open }], checked, state }

  const read = (area, key) => { try { return JSON.parse(window[area].getItem(key)); } catch { return null; } };
  const write = (area, key, value) => { try { window[area].setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };
  const today = () => new Date().toISOString().slice(0, 10);
  const isPro = () => getSeedAnalyticsPaidInfo().active;
  let usedInMemory = 0;
  const codesLeft = () => {
    const saved = read('localStorage', USAGE_KEY);
    return Math.max(0, FREE_CODES_PER_DAY - Math.max(usedInMemory, saved && saved.day === today() ? saved.used : 0));
  };
  const useCode = () => {
    usedInMemory = FREE_CODES_PER_DAY - codesLeft() + 1;
    write('localStorage', USAGE_KEY, { day: today(), used: usedInMemory });
  };
  const slug = (name) => name.toLowerCase().replace(/['’.!]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function fillPickers() {
    pickers.forEach((picker, index) => {
      if (index) picker.add(new Option('None', ''));
      [3, 2, 1, 0].forEach((rarity) => {
        const group = document.createElement('optgroup');
        group.label = RARITIES[rarity];
        POOLS[rarity].filter((name) => !CONDITIONAL.includes(name)).sort().forEach((name) => group.append(new Option(name, name)));
        picker.append(group);
      });
    });
    pickers[0].value = 'Blueprint';
    Object.keys(DECKS).forEach((deck) => form.elements.deck.add(new Option(deck, deck)));
  }

  function readQuery() {
    return {
      jokers: [...new Set(pickers.map((picker) => picker.value).filter(Boolean))],
      ante: Number(form.elements.ante.value),
      rerolls: Number(form.elements.rerolls.value),
      deck: form.elements.deck.value,
    };
  }

  function showQuery(query) {
    pickers.forEach((picker, index) => { picker.value = query.jokers[index] || ''; });
    form.elements.ante.value = query.ante;
    form.elements.rerolls.value = query.rerolls;
    form.elements.deck.value = query.deck;
  }

  function describe(place) {
    const where = `Ante ${place.ante}`;
    if (place.place === 'shop') return `${where}, shop card ${place.card} (${place.rerolls ? `${plural(place.rerolls, 'reroll')} in total` : 'no reroll'})`;
    const kind = place.pack.replace(/^(Jumbo|Mega) /, '');
    const first = place.earlier ? `, open the earlier ${kind}${place.earlier > 1 ? 's' : ''} of this ante first` : '';
    if (place.place === 'pack') return `${where}, shop ${place.shop}, ${place.pack}${first}`;
    return `${where}, shop ${place.shop}, The Soul in the ${place.pack}${first}${place.souls > 1 ? `, use ${plural(place.souls - 1, 'earlier Soul')} first` : ''}`;
  }

  function resultItem(result) {
    const visible = result.open || isPro();
    const item = document.createElement('li');
    item.className = `seed-finder-result${visible ? '' : ' is-locked'}`;
    const head = document.createElement('div');
    head.className = 'seed-finder-result-head';
    const code = document.createElement('code');
    code.textContent = visible ? result.seed : '••••••••';
    if (!visible) code.setAttribute('aria-label', 'Seed code hidden, included in Seed Pro');
    head.append(code);
    const act = (label, run) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'copyBtn';
      el.textContent = label;
      el.addEventListener('click', () => run(el));
      head.append(el);
    };
    if (visible) {
      act('Copy', (el) => copySeed(result.seed, el, 'seed-finder'));
      act('Analyze Seed', () => analyzeSeed(result.seed, 'seed-finder', { deck: search.query.deck }));
    } else {
      act('Unlock seed', () => openPro('finder_locked_seed'));
    }
    const places = document.createElement('ul');
    result.places.forEach((place) => {
      const line = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = place.joker;
      line.append(name, `: ${describe(place)}`);
      places.append(line);
    });
    item.append(head, places);
    return item;
  }

  function openPro(trigger) {
    window.openSeedProPaywall?.(trigger);
  }

  function renderStatus() {
    const { results, checked, state } = search;
    const count = `${checked.toLocaleString('en-US')} seeds checked`;
    if (state === 'running') status.textContent = `Searching… ${count}, ${results.length} found.`;
    else if (results.length) status.textContent = `${plural(results.length, 'seed')} found. ${count}.`;
    else if (state === 'failed') status.textContent = 'The search could not start in this browser. Reload the page and try again.';
    else status.textContent = `No match yet. ${count}. Search again to test new seeds, or allow a later ante, more rerolls or fewer Jokers.`;
  }

  function renderUpsell() {
    const locked = isPro() ? 0 : search.results.filter((result) => !result.open).length;
    // Shown from the click on, so it does not push the first result down when a locked seed turns up.
    upsell.hidden = isPro() || (!locked && search.state !== 'running');
    if (upsell.hidden) return;
    if (!locked) {
      upsellText.textContent = `Seed Pro shows every code this search finds. Free searches for one Joker show one code each, ${FREE_CODES_PER_DAY} a day.`;
      return;
    }
    upsellText.textContent = search.query.jokers.length > 1
      ? `${plural(locked, 'seed')} with ${search.query.jokers.join(' + ')} found. Seed Pro shows the codes.`
      : `${plural(locked, 'more seed')} with ${search.query.jokers[0]} found. Seed Pro shows every code. Free searches show one code each, ${FREE_CODES_PER_DAY} a day.`;
  }

  function renderAll() {
    if (!search) return;
    list.replaceChildren(...search.results.map(resultItem));
    renderStatus();
    renderUpsell();
  }

  function stop(state = 'done') {
    workers.forEach((worker) => worker.terminate());
    workers = [];
    button.textContent = 'Find seeds';
    if (!search || search.state !== 'running') return;
    search.state = state;
    write('sessionStorage', LAST_KEY, search);
    output.classList.remove('is-searching');
    renderStatus();
    renderUpsell();
    trackSeedAnalytics('seed_search_finished', {
      found: search.results.length, checked: search.checked, jokers: search.query.jokers.length, locked: search.results.filter((r) => !r.open).length,
    });
  }

  function addResult(hit) {
    // One free code for a single Joker. Combos are the Seed Pro feature.
    const free = !isPro() && search.query.jokers.length === 1 && !search.results.some((result) => result.open) && codesLeft() > 0;
    if (free) useCode();
    const result = { ...hit, open: free };
    search.results.push(result);
    list.append(resultItem(result));
    renderUpsell();
    if (search.results.length >= MAX_RESULTS) stop();
  }

  function start() {
    const query = readQuery();
    stop();
    search = { query, results: [], checked: 0, state: 'running' };
    list.replaceChildren();
    output.classList.add('is-searching');
    renderUpsell();
    button.textContent = 'Stop';
    renderStatus();
    trackSeedAnalytics('seed_search_started', { joker: query.jokers.map(slug).sort().join('+'), jokers: query.jokers.length, ante: query.ante, rerolls: query.rerolls, deck: query.deck });

    const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    let running = count;
    for (let i = 0; i < count; i += 1) {
      const worker = new Worker('/seed-search-worker.js?v=20261225');
      workers.push(worker);
      worker.onmessage = ({ data }) => {
        if (!workers.includes(worker)) return;
        search.checked += data.checked;
        if (data.hit) addResult(data.hit);
        if (!workers.length) return;
        renderStatus();
        if (data.done) { running -= 1; if (!running) stop(); }
      };
      worker.onerror = () => { if (workers.includes(worker)) stop('failed'); };
      worker.postMessage({ ...query, seconds: SECONDS });
    }
  }

  fillPickers();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (workers.length) stop(); else start();
  });
  root.querySelector('[data-finder-pro]').addEventListener('click', () => openPro('finder_upsell'));
  // Paying or signing in on this page, or coming back from PayPal, reveals the seeds already found.
  window.addEventListener('seedpro:change', renderAll);

  const wanted = new URLSearchParams(window.location.search).get('joker');
  const match = wanted && POOLS.flat().find((name) => slug(name) === slug(wanted) && !CONDITIONAL.includes(name));
  const last = read('sessionStorage', LAST_KEY);
  if (match) {
    pickers[0].value = match;
    if (POOLS[3].includes(match)) form.elements.ante.value = '2';
  } else if (last && Array.isArray(last.results) && last.query) {
    search = last;
    showQuery(last.query);
    renderAll();
  }
})();
