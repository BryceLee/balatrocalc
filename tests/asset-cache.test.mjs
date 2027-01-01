import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '..');
const source = readFileSync(resolve(root, 'functions/_middleware.js'), 'utf8');
const { onRequest } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const DEFAULT = 'public, max-age=0, must-revalidate';
const cacheOf = async (path, { status = 200, type = 'text/javascript' } = {}) => {
  const response = await onRequest({
    request: new Request(`https://balatrocalc.com${path}`),
    env: {},
    next: async () => new Response('body', { status, headers: { 'content-type': type, 'cache-control': DEFAULT } }),
  });
  assert.equal(await response.text(), 'body');
  return response.headers.get('cache-control');
};

test('every script and stylesheet URL carries the hash of its file', () => {
  execFileSync(process.execPath, [resolve(root, 'tools/version-assets.mjs'), '--check'], { cwd: root });
});

test('only files whose URL changes with their content are cached for long', async () => {
  const LONG = 'public, max-age=2592000';
  assert.equal(await cacheOf('/main.js?v=1a2b3c4d'), LONG);
  assert.equal(await cacheOf('/style.css?v=1a2b3c4d', { type: 'text/css' }), LONG);
  assert.equal(await cacheOf('/assets/Jokers.webp', { type: 'image/webp' }), LONG);
  assert.equal(await cacheOf('/worker.js'), DEFAULT);
  assert.equal(await cacheOf('/assets/Jokers.png', { type: 'image/png' }), DEFAULT);
  assert.equal(await cacheOf('/main.js?v=1a2b3c4d', { status: 404 }), DEFAULT);
  assert.equal(await cacheOf('/main.js?v=1a2b3c4d', { type: 'text/html' }), DEFAULT);
  assert.equal(await cacheOf('/?v=1', { type: 'text/html' }), DEFAULT);
  assert.equal(await cacheOf('/api/events?v=1', { type: 'application/json' }), DEFAULT);
});
