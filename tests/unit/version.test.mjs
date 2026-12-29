import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BUILD } from '../../src/version.js';

test('version.json matches the running build id', async () => {
  const raw = await readFile(new URL('../../version.json', import.meta.url), 'utf8');
  const data = JSON.parse(raw);
  assert.equal(data.version, BUILD);
});

test('service worker does not cache version.json and prefers the network for app code', async () => {
  const sw = await readFile(new URL('../../public/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /version\.json/);
  assert.match(sw, /network-first/);
  assert.doesNotMatch(sw, /cache-first \(query string ignored/);
});
