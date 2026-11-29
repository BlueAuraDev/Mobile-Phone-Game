import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/engine/rng.js';
import {
  COLS, ROWS, KINDS, WILD, EMPTY,
  makeGrid, idx, rowOf, colOf, groupAt, allGroups, bestGroup,
  clearCells, collapse, setCell, isFullColumn,
} from '../../src/engine/grid.js';
import { gridFrom, uniformGrid, noGroupsGrid } from './helpers.mjs';

test('constants and index helpers', () => {
  assert.equal(COLS, 6);
  assert.equal(ROWS, 7);
  assert.equal(KINDS, 5);
  assert.equal(WILD, 5);
  assert.equal(EMPTY, -1);
  assert.equal(idx(0, 0), 0);
  assert.equal(idx(1, 0), 6);
  assert.equal(idx(6, 5), 41);
  assert.equal(rowOf(41), 6);
  assert.equal(colOf(41), 5);
  assert.equal(rowOf(7), 1);
  assert.equal(colOf(7), 1);
});

test('makeGrid: 42 cells of kinds 0–4, no wilds, deterministic for a seed', () => {
  const g = makeGrid(makeRng('grid'));
  assert.equal(g.cols, 6);
  assert.equal(g.rows, 7);
  assert.equal(g.cells.length, 42);
  assert.ok(Array.isArray(g.cells), 'plain array for JSON');
  for (const v of g.cells) assert.ok(v >= 0 && v < KINDS);
  assert.deepEqual(makeGrid(makeRng('grid')).cells, g.cells);
});

test('groupAt: plain same-kind flood fill, 4-neighbour only', () => {
  const g = gridFrom([
    '001234',
    '001234',
    '110000',
    '234123',
    '234123',
    '234123',
    '234123',
  ]);
  // The 0-block top-left is (0,0),(0,1),(1,0),(1,1); the 0s on row 2 are
  // separated from it by the 1s at (2,0),(2,1).
  const group = groupAt(g, idx(0, 0));
  assert.deepEqual(group, [idx(0, 0), idx(0, 1), idx(1, 0), idx(1, 1)]);
  // Diagonal does not connect: row 2 zeros at cols 2–5 form their own group.
  assert.deepEqual(groupAt(g, idx(2, 2)), [idx(2, 2), idx(2, 3), idx(2, 4), idx(2, 5)]);
  // Singleton.
  assert.deepEqual(groupAt(g, idx(0, 2)), [idx(0, 2), idx(1, 2)]);
  assert.deepEqual(groupAt(g, idx(0, 5)), [idx(0, 5), idx(1, 5)]);
});

test('groupAt: empty or out-of-range → []', () => {
  const g = gridFrom([
    '......',
    '000000',
    '000000',
    '000000',
    '000000',
    '000000',
    '000000',
  ]);
  assert.deepEqual(groupAt(g, 0), []);
  assert.deepEqual(groupAt(g, -1), []);
  assert.deepEqual(groupAt(g, 42), []);
  assert.deepEqual(groupAt(g, 1.5), []);
});

test('groupAt: a wild bridges two same-kind regions but never continues into another kind', () => {
  const g = gridFrom([
    '0W0111',
    '222222',
    '333333',
    '444444',
    '111111',
    '222222',
    '333333',
  ]);
  // Tap the left 0: group = 0, W, 0 (the 1s beyond the wild are not included).
  assert.deepEqual(groupAt(g, idx(0, 0)), [idx(0, 0), idx(0, 1), idx(0, 2)]);
  // Tap a 1: the 1s at cols 3–5 touch no wild, so no bridge.
  assert.deepEqual(groupAt(g, idx(0, 3)), [idx(0, 3), idx(0, 4), idx(0, 5)]);
});

test('groupAt: wild adjacent to a kind joins that kind when the kind is tapped', () => {
  const g = gridFrom([
    'W12345',
    '012345',
    '012345',
    '012345',
    '012345',
    '012345',
    '012345',
  ]);
  const zeros = groupAt(g, idx(1, 0));
  assert.equal(zeros.length, 7);
  assert.ok(zeros.includes(idx(0, 0)), 'wild included');
  // The 1-column also touches the wild (it is at (0,0), neighbour of (0,1)).
  const ones = groupAt(g, idx(0, 1));
  assert.equal(ones.length, 8);
  assert.ok(ones.includes(idx(0, 0)));
});

test('groupAt: tapping a wild picks the neighbouring kind giving the largest group', () => {
  const g = gridFrom([
    '1W0000',
    '122222',
    '333333',
    '444444',
    '111111',
    '222222',
    '333333',
  ]);
  // Wild at (0,1): neighbours are 1 (left, group of 2 incl. (1,0)), 0 (right, 4), 2 (below, 5).
  const group = groupAt(g, idx(0, 1));
  assert.equal(group.length, 6); // wild + five 2s
  assert.ok(group.includes(idx(0, 1)));
  assert.ok(group.every((i) => g.cells[i] === 2 || g.cells[i] === WILD));
});

test('groupAt: tapping a wild with a tie picks the lowest kind id', () => {
  const g = gridFrom([
    '3W1...',
    '3.1...',
    '......',
    '......',
    '......',
    '......',
    '......',
  ]);
  // Wild at (0,1): left is kind 3 (group 2), right is kind 1 (group 2). Tie → kind 1.
  const group = groupAt(g, idx(0, 1));
  assert.deepEqual(group, [idx(0, 1), idx(0, 2), idx(1, 2)]);
});

test('groupAt: a group of only wilds matches itself; a lone wild is a singleton', () => {
  const g = gridFrom([
    'WW....',
    '......',
    '......',
    '......',
    '......',
    '......',
    '.....W',
  ]);
  assert.deepEqual(groupAt(g, 0), [0, 1]);
  assert.deepEqual(groupAt(g, 1), [0, 1]);
  assert.deepEqual(groupAt(g, idx(6, 5)), [idx(6, 5)]);
});

test('groupAt: tapping a wild surrounded by singletons of different kinds yields size 2', () => {
  const g = gridFrom([
    '.1....',
    '2W3...',
    '.4....',
    '......',
    '......',
    '......',
    '......',
  ]);
  const group = groupAt(g, idx(1, 1));
  assert.equal(group.length, 2);
  assert.ok(group.includes(idx(0, 1)), 'lowest kind id (1) wins the tie');
});

test('allGroups covers every non-empty cell exactly once', () => {
  const g = gridFrom([
    '0W0111',
    '222222',
    '3.3333',
    '444444',
    '111111',
    '222222',
    '333333',
  ]);
  const groups = allGroups(g);
  const seen = new Map();
  for (const grp of groups) {
    assert.ok(grp.length >= 1);
    for (const i of grp) {
      assert.ok(!seen.has(i), `cell ${i} in two groups`);
      seen.set(i, true);
    }
  }
  const nonEmpty = g.cells.filter((v) => v !== EMPTY).length;
  assert.equal(seen.size, nonEmpty);
  assert.equal(seen.size, 41);
});

test('bestGroup returns the largest tappable group or null', () => {
  assert.equal(bestGroup(noGroupsGrid()), null);
  const g = gridFrom([
    '001234',
    '001234',
    '113333',
    '234123',
    '234123',
    '234123',
    '234123',
  ]);
  const best = bestGroup(g);
  // Rows 3–6 form vertical runs of 4 in every column, so the best is at least 4
  // and equals the largest group allGroups finds (no wilds here).
  assert.ok(best.length >= 4);
  const all = allGroups(g);
  const maxLen = Math.max(...all.map((x) => x.length));
  assert.equal(best.length, maxLen);
  const u = bestGroup(uniformGrid(2));
  assert.equal(u.length, 42);
});

test('bestGroup considers what a wild would clear when tapped', () => {
  // Only groups ≥ 2 are via the wild bridging two separate 0s.
  const g = gridFrom([
    '0W0...',
    '......',
    '......',
    '......',
    '......',
    '......',
    '......',
  ]);
  assert.deepEqual(bestGroup(g), [0, 1, 2]);
});

test('clearCells and setCell are pure and return new grids', () => {
  const g = uniformGrid(1);
  const cleared = clearCells(g, [0, 1, 41]);
  assert.equal(cleared.cells[0], EMPTY);
  assert.equal(cleared.cells[1], EMPTY);
  assert.equal(cleared.cells[41], EMPTY);
  assert.equal(g.cells[0], 1, 'original untouched');
  assert.notEqual(cleared.cells, g.cells);

  const set = setCell(g, 5, WILD);
  assert.equal(set.cells[5], WILD);
  assert.equal(g.cells[5], 1);
  // Out of range is ignored, not thrown.
  assert.deepEqual(setCell(g, 99, WILD).cells, g.cells);
});

test('collapse: gravity moves tiles straight down, preserving order per column', () => {
  const g = gridFrom([
    '1.....',
    '2.....',
    '......',
    '3.....',
    '......',
    '......',
    '4.....',
  ]);
  const { grid, moves, spawned } = collapse(g, makeRng('x'), () => 9);
  // Column 0 bottom-up: 4,3,2,1 then spawns above.
  assert.equal(grid.cells[idx(6, 0)], 4);
  assert.equal(grid.cells[idx(5, 0)], 3);
  assert.equal(grid.cells[idx(4, 0)], 2);
  assert.equal(grid.cells[idx(3, 0)], 1);
  for (let r = 0; r < 3; r++) assert.equal(grid.cells[idx(r, 0)], 9, `spawned row ${r}`);
  // Moves recorded for the three tiles that fell (4 did not move).
  assert.deepEqual(
    moves.sort((a, b) => a.from - b.from),
    [
      { from: idx(0, 0), to: idx(3, 0) },
      { from: idx(1, 0), to: idx(4, 0) },
      { from: idx(3, 0), to: idx(5, 0) },
    ],
  );
  // Spawned: 3 in column 0, 7 in each of columns 1–5.
  assert.equal(spawned.length, 3 + 7 * 5);
  assert.ok(spawned.includes(idx(0, 0)) && spawned.includes(idx(2, 0)) && !spawned.includes(idx(3, 0)));
  // No empties remain.
  assert.ok(grid.cells.every((v) => v !== EMPTY));
  // Pure.
  assert.equal(g.cells[idx(0, 0)], 1);
});

test('collapse: default spawner uses rng.int(KINDS) deterministically', () => {
  const g = clearCells(uniformGrid(0), [0, 1, 2, 3, 4, 5]); // top row emptied
  const a = collapse(g, makeRng('spawn'));
  const b = collapse(g, makeRng('spawn'));
  assert.deepEqual(a.grid.cells, b.grid.cells);
  assert.deepEqual(a.spawned, [0, 1, 2, 3, 4, 5]);
  assert.equal(a.moves.length, 0, 'nothing below an empty top row moves');
  for (const i of a.spawned) assert.ok(a.grid.cells[i] >= 0 && a.grid.cells[i] < KINDS);
});

test('collapse on a full grid changes nothing', () => {
  const g = makeGrid(makeRng('full'));
  const { grid, moves, spawned } = collapse(g, makeRng('x'));
  assert.deepEqual(grid.cells, g.cells);
  assert.equal(moves.length, 0);
  assert.equal(spawned.length, 0);
});

test('isFullColumn', () => {
  const g = uniformGrid(0);
  const col2 = [0, 1, 2, 3, 4, 5, 6].map((r) => idx(r, 2));
  assert.equal(isFullColumn(g, col2), true);
  assert.equal(isFullColumn(g, col2.slice(1)), false);
  assert.equal(isFullColumn(g, [...col2.slice(0, 6), idx(6, 3)]), false, 'mixed columns');
  assert.equal(isFullColumn(g, groupAt(g, 0)), true, 'whole grid contains full columns');
  assert.equal(isFullColumn(g, []), false);
  assert.equal(isFullColumn(g, null), false);
  // A long horizontal group of 7+ cells without a full column.
  const row = [0, 1, 2, 3, 4, 5, 6, 7];
  assert.equal(isFullColumn(g, row), false);
});
