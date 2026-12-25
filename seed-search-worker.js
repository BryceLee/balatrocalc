// Tests random seeds until told to stop. Messages out: { checked, hit? }.
importScripts('seed-search.js?v=20261225');

self.onmessage = ({ data: options }) => {
  const { check, randomSeed } = self.SeedSearch;
  const until = Date.now() + options.seconds * 1000;
  const batch = () => {
    let checked = 0;
    const pause = Date.now() + 200;
    while (Date.now() < pause) {
      for (let i = 0; i < 100; i += 1) {
        const seed = randomSeed();
        const places = check(seed, options);
        checked += 1;
        if (places) {
          self.postMessage({ checked, hit: { seed, places } });
          checked = 0;
        }
      }
    }
    const done = Date.now() >= until;
    self.postMessage({ checked, done });
    if (!done) setTimeout(batch, 0);
  };
  batch();
};
