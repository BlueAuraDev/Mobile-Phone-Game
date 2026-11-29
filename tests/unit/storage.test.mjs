/**
 * storage.js — never throws, round-trips JSON, degrades gracefully.
 * Runs under node:test with fake `localStorage` globals.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, load, save, remove } from '../../src/platform/storage.js';

/** Minimal in-memory Storage look-alike. */
function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    _map: m,
  };
}

const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
const original = had ? globalThis.localStorage : undefined;

function setLocalStorage(value) {
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
}

beforeEach(() => setLocalStorage(fakeStorage()));
afterEach(() => {
  if (had) setLocalStorage(original);
  else delete globalThis.localStorage;
  // Clear module memory mirror between tests.
  for (const k of Object.values(KEYS)) remove(k);
  remove('tmp');
});

test('KEYS are versioned, stable strings', () => {
  assert.equal(KEYS.run, 'bloomrun.run.v1');
  assert.equal(KEYS.profile, 'bloomrun.profile.v1');
  assert.equal(KEYS.settings, 'bloomrun.settings.v1');
  assert.ok(Object.isFrozen(KEYS));
});

test('save/load round-trips JSON values', () => {
  const settings = { sound: true, haptics: false, reduceEffects: false, largeText: true, palette: 'dusk' };
  assert.equal(save(KEYS.settings, settings), true);
  assert.deepEqual(load(KEYS.settings, null), settings);
  assert.equal(globalThis.localStorage.getItem(KEYS.settings), JSON.stringify(settings));
  // Primitives and arrays too.
  save('tmp', 42);
  assert.equal(load('tmp'), 42);
  save('tmp', [1, 'two', null]);
  assert.deepEqual(load('tmp'), [1, 'two', null]);
});

test('load returns the fallback when nothing is stored', () => {
  assert.equal(load(KEYS.run, null), null);
  const fb = { lifetimeSeeds: 0 };
  assert.equal(load(KEYS.profile, fb), fb);
  assert.equal(load('missing'), undefined);
});

test('load returns the fallback on corrupt JSON', () => {
  globalThis.localStorage.setItem(KEYS.run, '{not json');
  assert.deepEqual(load(KEYS.run, { ok: true }), { ok: true });
});

test('remove deletes the key and later loads see the fallback', () => {
  save(KEYS.run, { phase: 'play' });
  assert.equal(remove(KEYS.run), true);
  assert.equal(globalThis.localStorage.getItem(KEYS.run), null);
  assert.equal(load(KEYS.run, 'gone'), 'gone');
});

test('save(key, undefined) removes the key', () => {
  save('tmp', 1);
  save('tmp', undefined);
  assert.equal(load('tmp', 'none'), 'none');
});

test('never throws when localStorage is missing; memory fallback round-trips', () => {
  setLocalStorage(undefined);
  assert.doesNotThrow(() => save(KEYS.profile, { lifetimeSeeds: 5 }));
  assert.equal(save(KEYS.profile, { lifetimeSeeds: 5 }), false, 'reports not durable');
  assert.deepEqual(load(KEYS.profile, null), { lifetimeSeeds: 5 }, 'still readable this session');
  assert.doesNotThrow(() => remove(KEYS.profile));
  assert.equal(load(KEYS.profile, null), null);
});

test('never throws when accessing localStorage itself throws (private mode)', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('SecurityError');
    },
  });
  assert.doesNotThrow(() => save('tmp', { a: 1 }));
  assert.deepEqual(load('tmp', null), { a: 1 });
  assert.doesNotThrow(() => remove('tmp'));
});

test('never throws on quota errors; value stays readable via memory', () => {
  const ls = fakeStorage();
  ls.setItem = () => {
    const e = new Error('QuotaExceededError');
    e.name = 'QuotaExceededError';
    throw e;
  };
  setLocalStorage(ls);
  assert.equal(save(KEYS.run, { big: 'x'.repeat(10) }), false);
  assert.deepEqual(load(KEYS.run, null), { big: 'x'.repeat(10) });
});

test('never throws when getItem/removeItem throw', () => {
  const ls = fakeStorage();
  ls.getItem = () => {
    throw new Error('boom');
  };
  ls.removeItem = () => {
    throw new Error('boom');
  };
  setLocalStorage(ls);
  assert.equal(load(KEYS.settings, 'fb'), 'fb');
  assert.equal(remove(KEYS.settings), false);
});

test('unserialisable values are refused quietly', () => {
  const cyc = {};
  cyc.self = cyc;
  assert.equal(save('tmp', cyc), false);
  assert.equal(load('tmp', 'fb'), 'fb');
});
