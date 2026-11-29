/**
 * Shared test helpers (not a test file: no `.test.mjs` suffix).
 */
import { COLS, ROWS, WILD, EMPTY } from '../../src/engine/grid.js';

/**
 * Build a grid from 7 strings of 6 characters. '0'–'4' flower kinds,
 * 'W' or '5' wild, '.' empty.
 */
export function gridFrom(rows) {
  if (rows.length !== ROWS) throw new Error(`need ${ROWS} rows`);
  const cells = [];
  for (const row of rows) {
    if (row.length !== COLS) throw new Error(`need ${COLS} cols in "${row}"`);
    for (const ch of row) {
      if (ch === '.') cells.push(EMPTY);
      else if (ch === 'W' || ch === '5') cells.push(WILD);
      else cells.push(Number(ch));
    }
  }
  return { cols: COLS, rows: ROWS, cells };
}

/** A grid where every cell is the same kind. */
export function uniformGrid(kind) {
  return { cols: COLS, rows: ROWS, cells: new Array(COLS * ROWS).fill(kind) };
}

/**
 * A checkerboard-ish grid with no group of size ≥ 2 anywhere
 * (kinds cycle so that no two 4-neighbours match).
 */
export function noGroupsGrid() {
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) cells.push((r + 2 * c) % 5);
  }
  return { cols: COLS, rows: ROWS, cells };
}

/** Render a grid as strings (for failure messages). */
export function show(grid) {
  const out = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = '';
    for (let c = 0; c < grid.cols; c++) {
      const v = grid.cells[r * grid.cols + c];
      line += v === EMPTY ? '.' : v === WILD ? 'W' : String(v);
    }
    out.push(line);
  }
  return out.join('\n');
}
