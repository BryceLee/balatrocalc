import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { pages, stateOf, outputs, Hand, JokerExample } from '../tools/build-joker-pages.mjs';
import { referenceScore } from './helpers/balatro-reference.mjs';

const { jokerRarity } = vm.runInNewContext(`${readFileSync(new URL('../balatro-sim.js', import.meta.url), 'utf8')}\n;({ jokerRarity })`);
const root = resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(resolve(root, file), 'utf8');

test('published Joker pages, guide list and sitemap match their source', () => {
  for (const [file, text] of outputs()) assert.ok(existsSync(resolve(root, file)) && read(file) === text, `${file}: run node tools/build-joker-pages.mjs`);
});

test('every example scores what the independent port of the game scores', () => {
  let checked = 0;
  for (const page of pages) {
    for (const example of page.cases) {
      const state = stateOf(page, example);
      const ours = JokerExample.score(state, Hand);
      const board = JokerExample.board(state);
      for (const [mode, score] of [[0, ours.best.score], [1, ours.score]]) {
        const reference = referenceScore({ ...JSON.parse(JSON.stringify(board)), rarity: jokerRarity }, mode).score;
        const expected = Math.floor(reference * (1 + 1e-12));
        assert.equal(score, expected, `${page.name}: ${example.label} (mode ${mode})`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 200);
});

test('pages are few, distinct and linked to each other', () => {
  assert.equal(pages.length, 30);
  for (const key of ['slug', 'title', 'meta', 'h1', 'question', 'answer']) assert.equal(new Set(pages.map((p) => p[key])).size, 30, key);
  const slugs = new Set(pages.map((p) => p.slug));
  const linked = new Set();
  const paragraphs = new Set();
  for (const page of pages) {
    assert.ok(page.title.length <= 70, `${page.title} is too long`);
    assert.ok(page.meta.length >= 100 && page.meta.length <= 160, `${page.name} description: ${page.meta.length}`);
    for (const [slug] of page.related) { assert.ok(slugs.has(slug) && slug !== page.slug, `${page.name} -> ${slug}`); linked.add(slug); }
    for (const text of page.sections.flatMap((s) => s[1])) { assert.ok(!paragraphs.has(text)); paragraphs.add(text); }
    assert.doesNotMatch(read(`jokers/${page.slug}/index.html`).replace(/<script[\s\S]*?<\/script>/g, ''), /\{[drs]\d|undefined|NaN/, page.name);
  }
  assert.ok(linked.size >= 25);
});
