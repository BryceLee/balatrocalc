import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const LANGS = { cn: 'zh_CN', tw: 'zh_TW', ja: 'ja', ko: 'ko', fr: 'fr', de: 'de', es: 'es_ES', ru: 'ru' };
const dictionary = (lang) => JSON.parse(fs.readFileSync(`i18n/ui/${lang}.json`, 'utf8'));

function loadCards(strings) {
  const context = vm.createContext({ console });
  context.window = { UI_STRINGS: strings };
  vm.runInContext(fs.readFileSync('cards.js', 'utf8') +
    ';const hands = Array.from({ length: 13 }, () => ({ name: "Pair" })); ' +
    'this.api = { jokerTexts, jokerTextVars, uiText, renderJokerDescription };', context);
  return context.api;
}

test('localized calculator pages have no English interface text left', () => {
  const run = spawnSync(process.execPath, ['tools/localize-ui.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('every language translates the same strings and card buttons', () => {
  const base = dictionary('cn');
  for (const lang of Object.keys(LANGS)) {
    const { strings, tips } = dictionary(lang);
    assert.deepEqual(Object.keys(strings).sort(), Object.keys(base.strings).sort(), lang);
    assert.deepEqual(Object.keys(tips), Object.keys(base.tips), lang);
    for (const [key, value] of Object.entries(strings)) {
      assert.ok(value, `${lang}: ${key}`);
      assert.deepEqual((value.match(/\{\w+\}/g) || []).sort(), (key.match(/\{\w+\}/g) || []).sort(), `${lang}: ${key}`);
    }
  }
});

test('runtime strings the calculator asks for are translated', () => {
  const strings = dictionary('cn').strings;
  const { jokerTexts } = loadCards({});
  const labels = jokerTexts.flat().map((entry) => entry?.[2]).filter(Boolean);
  const names = [...fs.readFileSync('main.js', 'utf8').matchAll(/^\s+(?:name|planet): "([^"]+)"/gm)].map((match) => match[1]);
  const calls = ['main.js', 'manageWorkers.js', 'breakdown.js', 'cards.js']
    .flatMap((file) => [...fs.readFileSync(file, 'utf8').matchAll(/uiText\('([^']+)'/g)].map((match) => match[1]));
  for (const text of [...labels, ...names, ...calls]) assert.ok(strings[text], `not translated: ${text}`);
});

test('localized Joker descriptions show real numbers', () => {
  const { jokerTexts, jokerTextVars } = loadCards({});
  const known = new Set(jokerTexts.flat().map((entry) => entry?.[0]));
  for (const name of Object.keys(jokerTextVars)) assert.ok(known.has(name), name);
  for (const file of Object.values(LANGS)) {
    const jokers = Object.values(JSON.parse(fs.readFileSync(`assets/i18n/${file}.json`, 'utf8')).descriptions.Joker);
    for (const joker of jokers) {
      const name = joker.en_name === 'Riff-Raff' ? 'Riff-raff' : joker.en_name;
      assert.ok(known.has(name), `${file}: ${name}`);
      for (const [, slot] of joker.text.join(' ').matchAll(/#(\d)#/g)) {
        assert.notEqual(jokerTextVars[name]?.[slot - 1], undefined, `${file}: ${name} #${slot}#`);
      }
    }
  }
});
