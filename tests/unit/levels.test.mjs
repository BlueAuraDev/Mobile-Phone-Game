import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, WORLDS, dailyLevel, starsFor, levelById, goalSentence } from '../../src/engine/levels.js';
import { startLevel, step, hintIndex } from '../../src/engine/game.js';
import { groupAt } from '../../src/engine/board.js';

test('campaign has 36 levels across 4 worlds', () => {
  assert.equal(LEVELS.length, 36);
  assert.equal(WORLDS.length, 4);
  const ids = LEVELS.map((l) => l.id);
  assert.deepEqual(ids, Array.from({ length: 36 }, (_, i) => i + 1));
});

test('each level has moves, goals, and ordered star marks', () => {
  for (const level of LEVELS) {
    assert.ok(level.moves >= 26, `level ${level.id} moves`);
    assert.match(goalSentence(level), /^Goal:/);
    assert.ok(level.goals.length >= 1, `level ${level.id} goals`);
    assert.ok(level.star3 > level.star2, `level ${level.id} stars`);
    assert.ok(level.star2 >= 1);
    assert.ok(level.kinds >= 3 && level.kinds <= 5);
    for (const g of level.goals) {
      if (g.type === 'collect') assert.ok(g.kind < level.kinds, `level ${level.id} collect kind`);
    }
    for (const [r, c] of [...level.weeds, ...level.stones, ...level.frost]) {
      assert.ok(r >= 0 && r < 7 && c >= 0 && c < 6, `level ${level.id} blocker bounds`);
    }
  }
});

test('worlds cover the campaign without gaps', () => {
  assert.equal(WORLDS[0].from, 1);
  assert.equal(WORLDS[3].to, 36);
  for (let i = 1; i < WORLDS.length; i++) assert.equal(WORLDS[i].from, WORLDS[i - 1].to + 1);
});

test('new blockers are introduced on dedicated levels', () => {
  assert.ok(levelById(5).weeds.length > 0);
  assert.equal(levelById(5).stones.length, 0);
  assert.ok(levelById(11).frost.length > 0);
  assert.ok(levelById(14).stones.length > 0);
});

test('starsFor awards 1 to 3 stars from leftover moves', () => {
  const level = levelById(1);
  assert.equal(starsFor(level, false, 4), 0);
  assert.equal(starsFor(level, true, 0), 1);
  assert.equal(starsFor(level, true, level.star2), 2);
  assert.equal(starsFor(level, true, level.star3), 3);
});

function greedyTap(state) {
  let best = -1;
  let bi = -1;
  for (let i = 0; i < state.board.cells.length; i++) {
    const g = groupAt(state.board, i);
    if (g.length < 2) continue;
    let score = g.length;
    const kind = state.board.cells[i].f;
    for (const goal of state.goals) {
      if (goal.type === 'collect' && (goal.have || 0) < goal.count && goal.kind === kind) score += 40 + g.length * 8;
    }
    if (score > best) {
      best = score;
      bi = i;
    }
  }
  return bi;
}

test('level 1 needs at least 20 greedy taps and does not end early', () => {
  let state = startLevel(levelById(1));
  const hint = hintIndex(state);
  assert.ok(hint != null);
  assert.ok(groupAt(state.board, hint).length >= 2);
  let taps = 0;
  while (state.phase === 'play' && taps < 80) {
    if (taps === 5) assert.equal(state.phase, 'play');
    const i = greedyTap(state);
    assert.ok(i >= 0);
    state = step(state, { type: 'tap', index: i }).state;
    taps += 1;
  }
  assert.equal(state.phase, 'won');
  assert.ok(taps >= 20, `level 1 ended in ${taps} taps`);
});

test('campaign levels stay open after a handful of taps', () => {
  for (const level of LEVELS) {
    let state = startLevel(level);
    for (let n = 0; n < 5; n++) {
      assert.equal(state.phase, 'play', `level ${level.id} ended after ${n} taps`);
      const i = greedyTap(state);
      assert.ok(i >= 0, `level ${level.id} had no move`);
      state = step(state, { type: 'tap', index: i }).state;
    }
    assert.equal(state.phase, 'play', `level ${level.id} ended within 5 taps`);
  }
});

test('daily level is stable for a date', () => {
  const a = dailyLevel('2026-12-29');
  const b = dailyLevel('2026-12-29');
  assert.equal(a.seed, b.seed);
  const sa = startLevel(a);
  const sb = startLevel(b);
  assert.deepEqual(sa.board.cells, sb.board.cells);
});

test('invalid tap does not spend a move', () => {
  const state = startLevel(levelById(2));
  let singleton = -1;
  for (let i = 0; i < state.board.cells.length; i++) {
    if (groupAt(state.board, i).length === 1) { singleton = i; break; }
  }
  if (singleton < 0) return;
  const next = step(state, { type: 'tap', index: singleton });
  assert.equal(next.state.moves, state.moves);
  assert.equal(next.events[0].type, 'invalid');
});
