import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNLOCKS, unlockedFor, newlyUnlocked } from '../../src/engine/unlocks.js';
import { CHARMS } from '../../src/engine/charms.js';

test('UNLOCKS tiers match DESIGN.md', () => {
  assert.deepEqual(UNLOCKS.map((t) => t.seeds), [0, 300, 700, 1200, 1800, 2500, 3500]);
  assert.equal(UNLOCKS[0].charms.length, 12);
  assert.deepEqual(UNLOCKS[0].palettes, ['meadow']);
  assert.deepEqual(UNLOCKS[1].charms, ['pollen', 'moon']);
  assert.deepEqual(UNLOCKS[2].charms, ['bee', 'frost']);
  assert.deepEqual(UNLOCKS[2].palettes, ['dusk']);
  assert.deepEqual(UNLOCKS[3].charms, ['sprinkler', 'mulch']);
  assert.deepEqual(UNLOCKS[4].charms, ['rainbow', 'gust']);
  assert.deepEqual(UNLOCKS[4].palettes, ['tidepool']);
  assert.deepEqual(UNLOCKS[5].charms, ['lantern', 'seedbank']);
  assert.deepEqual(UNLOCKS[6].charms, ['twin', 'meadow']);
  assert.deepEqual(UNLOCKS[6].palettes, ['night-garden']);
  // Every charm appears in exactly one tier.
  const all = UNLOCKS.flatMap((t) => t.charms);
  assert.equal(all.length, 24);
  assert.equal(new Set(all).size, 24);
  assert.deepEqual(all.slice().sort(), CHARMS.map((c) => c.id).sort());
});

test('unlockedFor at thresholds and in between', () => {
  assert.equal(unlockedFor(0).charms.length, 12);
  assert.deepEqual(unlockedFor(0).palettes, ['meadow']);
  assert.equal(unlockedFor(299).charms.length, 12);
  assert.equal(unlockedFor(300).charms.length, 14);
  assert.ok(unlockedFor(300).charms.includes('moon'));
  assert.equal(unlockedFor(699).palettes.length, 1);
  assert.deepEqual(unlockedFor(700).palettes, ['meadow', 'dusk']);
  assert.equal(unlockedFor(1200).charms.length, 18);
  assert.equal(unlockedFor(1800).charms.length, 20);
  assert.equal(unlockedFor(2500).charms.length, 22);
  assert.equal(unlockedFor(3500).charms.length, 24);
  assert.equal(unlockedFor(99999).charms.length, 24);
  assert.deepEqual(unlockedFor(99999).palettes, ['meadow', 'dusk', 'tidepool', 'night-garden']);
});

test('unlockedFor tolerates bad input', () => {
  assert.equal(unlockedFor(undefined).charms.length, 12);
  assert.equal(unlockedFor(NaN).charms.length, 12);
  assert.equal(unlockedFor(-50).charms.length, 12);
  assert.equal(unlockedFor('700').charms.length, 16);
});

test('newlyUnlocked reports exactly the thresholds crossed, charms before palettes', () => {
  assert.deepEqual(newlyUnlocked(0, 299), []);
  assert.deepEqual(newlyUnlocked(0, 300), [
    { type: 'charm', id: 'pollen' },
    { type: 'charm', id: 'moon' },
  ]);
  assert.deepEqual(newlyUnlocked(300, 300), [], 'already at threshold');
  assert.deepEqual(newlyUnlocked(650, 750), [
    { type: 'charm', id: 'bee' },
    { type: 'charm', id: 'frost' },
    { type: 'palette', id: 'dusk' },
  ]);
  // Crossing two tiers in one run.
  const two = newlyUnlocked(250, 1200);
  assert.deepEqual(two.map((u) => u.id), ['pollen', 'moon', 'bee', 'frost', 'dusk', 'sprinkler', 'mulch']);
  // Tier 0 is never "newly" unlocked.
  assert.ok(!newlyUnlocked(-1, 10).some((u) => u.id === 'sun'));
  // Going backwards or no change yields nothing.
  assert.deepEqual(newlyUnlocked(1000, 500), []);
  assert.deepEqual(newlyUnlocked(5000, 9000), []);
});
