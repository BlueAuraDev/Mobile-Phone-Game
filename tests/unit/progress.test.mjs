import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultProgress,
  recordWin,
  spendLife,
  refillLives,
  totalStars,
  newlyUnlocked,
  LIFE_MS,
  MAX_LIVES,
} from '../../src/engine/progress.js';

test('winning a level unlocks the next and keeps the best stars', () => {
  let p = defaultProgress();
  p = recordWin(p, 1, 2);
  assert.equal(p.unlockedLevel, 2);
  assert.equal(p.stars[1], 2);
  p = recordWin(p, 1, 1);
  assert.equal(p.stars[1], 2);
  p = recordWin(p, 1, 3);
  assert.equal(p.stars[1], 3);
  assert.equal(totalStars(p), 3);
});

test('a loss spends a petal and time restores it', () => {
  let p = defaultProgress();
  const now = 1_000_000;
  p = spendLife(p, now);
  assert.equal(p.lives, MAX_LIVES - 1);
  p = refillLives(p, now + LIFE_MS);
  assert.equal(p.lives, MAX_LIVES);
});

test('star totals unlock palettes and tools', () => {
  const gained = newlyUnlocked(5, 6);
  assert.ok(gained.some((u) => u.id === 'palette-orchard'));
  assert.equal(newlyUnlocked(6, 6).length, 0);
});
