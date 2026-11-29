import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, hashString } from '../../src/engine/rng.js';

test('hashString is deterministic, 32-bit unsigned, and spreads similar strings', () => {
  const a = hashString('2026-11-29');
  assert.equal(a, hashString('2026-11-29'));
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 0xffffffff);
  assert.notEqual(a, hashString('2026-11-30'));
  assert.notEqual(hashString(''), hashString(' '));
});

test('same seed → identical sequence (string and number seeds)', () => {
  for (const seed of ['daily-2026-11-29', 42, 'bloom']) {
    const a = makeRng(seed);
    const b = makeRng(seed);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    assert.deepEqual(seqA, seqB);
  }
});

test('different seeds → different sequences', () => {
  const a = makeRng('one');
  const b = makeRng('two');
  const seqA = Array.from({ length: 10 }, () => a.next());
  const seqB = Array.from({ length: 10 }, () => b.next());
  assert.notDeepEqual(seqA, seqB);
});

test('next() stays in [0,1) and int(n) in [0,n)', () => {
  const rng = makeRng('range');
  for (let i = 0; i < 5000; i++) {
    const f = rng.next();
    assert.ok(f >= 0 && f < 1, `next ${f}`);
    const n = rng.int(7);
    assert.ok(Number.isInteger(n) && n >= 0 && n < 7, `int ${n}`);
  }
  assert.equal(rng.int(0), 0);
  assert.equal(rng.int(-3), 0);
});

test('int(n) covers every value roughly uniformly', () => {
  const rng = makeRng('uniform');
  const counts = new Array(5).fill(0);
  for (let i = 0; i < 20000; i++) counts[rng.int(5)]++;
  for (const c of counts) assert.ok(c > 3500 && c < 4500, `bucket ${c}`);
});

test('pick returns an element; shuffle returns a permutation without mutating input', () => {
  const rng = makeRng('pick');
  const arr = [1, 2, 3, 4, 5, 6];
  for (let i = 0; i < 100; i++) assert.ok(arr.includes(rng.pick(arr)));
  assert.equal(rng.pick([]), undefined);
  const copy = arr.slice();
  const shuffled = rng.shuffle(arr);
  assert.deepEqual(arr, copy, 'input untouched');
  assert.deepEqual(shuffled.slice().sort((a, b) => a - b), copy);
  // Over many shuffles the order must sometimes change.
  let changed = false;
  for (let i = 0; i < 20 && !changed; i++) changed = rng.shuffle(arr).join() !== arr.join();
  assert.ok(changed);
});

test('state() is a plain serialisable object and makeRng.from restores exactly', () => {
  const rng = makeRng('restore');
  for (let i = 0; i < 17; i++) rng.next();
  const snap = rng.state();
  const json = JSON.stringify(snap);
  assert.deepEqual(JSON.parse(json), snap);

  const restored = makeRng.from(JSON.parse(json));
  const a = Array.from({ length: 30 }, () => rng.next());
  const b = Array.from({ length: 30 }, () => restored.next());
  assert.deepEqual(a, b);

  // Taking a snapshot does not advance or alter the generator.
  const r2 = makeRng('restore');
  const before = r2.state();
  r2.state();
  assert.deepEqual(r2.state(), before);
});

test('makeRng.from accepts a bare number and rejects garbage', () => {
  const a = makeRng.from(12345);
  const b = makeRng.from({ a: 12345 });
  assert.equal(a.next(), b.next());
  assert.throws(() => makeRng.from(null));
  assert.throws(() => makeRng.from({}));
});
