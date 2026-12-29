import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/engine/rng.js';
import { makeBoard, groupAt, clearGroup, collapse, flowerCell } from '../../src/engine/board.js';

test('matching group clears and adjacent weed takes damage', () => {
  const board = {
    cols: 6,
    rows: 7,
    cells: Array.from({ length: 42 }, () => flowerCell(1)),
  };
  board.cells[0] = flowerCell(0);
  board.cells[1] = flowerCell(0);
  board.cells[2] = { f: null, weed: 1, stone: 0, frost: 0 };
  assert.deepEqual(groupAt(board, 0), [0, 1]);
  const result = clearGroup(board, 0);
  assert.equal(result.k, 2);
  assert.equal(result.weeds, 1);
  assert.equal(result.board.cells[2].weed, 0);
});

test('stones need two adjacent clears', () => {
  const board = {
    cols: 6,
    rows: 7,
    cells: Array.from({ length: 42 }, () => flowerCell(2)),
  };
  board.cells[0] = flowerCell(0);
  board.cells[1] = flowerCell(0);
  board.cells[2] = { f: null, weed: 0, stone: 2, frost: 0 };
  const once = clearGroup(board, 0);
  assert.equal(once.stones, 0);
  assert.equal(once.board.cells[2].stone, 1);
});

test('collapse keeps blockers in place and fills open tops', () => {
  const rng = makeRng('collapse');
  const board = makeBoard(rng, { weeds: [[3, 0]] });
  board.cells[6 * 6] = { f: null, weed: 0, stone: 0, frost: 0 };
  const fallen = collapse(board, rng, 5);
  assert.equal(fallen.board.cells[3 * 6].weed, 1);
  assert.ok(fallen.board.cells[0].f != null);
});

test('frost on a cleared flower counts as thawed', () => {
  const board = {
    cols: 6,
    rows: 7,
    cells: Array.from({ length: 42 }, () => flowerCell(3)),
  };
  board.cells[0] = flowerCell(4, 1);
  board.cells[1] = flowerCell(4, 0);
  const result = clearGroup(board, 0);
  assert.equal(result.frost, 1);
});
