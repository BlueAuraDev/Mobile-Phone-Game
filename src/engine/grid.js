/**
 * grid.js — the 6×7 flower grid and its pure operations.
 *
 * Grid shape: { cols, rows, cells: number[] } with index i = row * cols + col,
 * row 0 at the top. Cell values: 0–4 flower kinds, 5 = WILD, -1 = EMPTY.
 * `cells` is a plain array (not a typed array) so state stays JSON-serialisable.
 *
 * Wild matching rule (see ARCHITECTURE.md): two cells are connected if either
 * is WILD or their kinds are equal. To keep flood fills sane, a WILD joins the
 * group of the tapped non-wild kind; tapping a WILD directly picks the kind
 * that yields the largest group (ties → lowest kind id). A group made only of
 * wilds matches itself.
 */

export const COLS = 6;
export const ROWS = 7;
export const KINDS = 5;
export const WILD = 5;
export const EMPTY = -1;

/** @returns {number} flat index for (row, col) on the standard grid */
export function idx(row, col) {
  return row * COLS + col;
}

/** @returns {number} row of flat index i on the standard grid */
export function rowOf(i) {
  return Math.floor(i / COLS);
}

/** @returns {number} column of flat index i on the standard grid */
export function colOf(i) {
  return i % COLS;
}

/**
 * Build a full random grid of flower kinds 0–4 (no wilds, no empties).
 * Consumes exactly COLS*ROWS values from the rng, in index order.
 * @param {{int:(n:number)=>number}} rng
 */
export function makeGrid(rng) {
  const cells = new Array(COLS * ROWS);
  for (let i = 0; i < cells.length; i++) cells[i] = rng.int(KINDS);
  return { cols: COLS, rows: ROWS, cells };
}

/** Shallow-copy a grid with a fresh cells array. */
function copyGrid(grid) {
  return { cols: grid.cols, rows: grid.rows, cells: grid.cells.slice() };
}

/** Is `i` a valid index into this grid? */
function inBounds(grid, i) {
  return Number.isInteger(i) && i >= 0 && i < grid.cols * grid.rows;
}

/** 4-neighbour indices of i (up, down, left, right), within bounds. */
function neighbours(grid, i) {
  const { cols, rows } = grid;
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out = [];
  if (r > 0) out.push(i - cols);
  if (r < rows - 1) out.push(i + cols);
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  return out;
}

/**
 * Flood fill from `start` through cells that are `kind` or WILD.
 * (When kind === WILD this collects a wild-only group.)
 * @returns {number[]} sorted ascending
 */
function flood(grid, start, kind) {
  const { cells } = grid;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    for (const n of neighbours(grid, i)) {
      if (seen.has(n)) continue;
      const v = cells[n];
      if (v === kind || v === WILD) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

/**
 * The connected group containing cell i.
 * - Non-wild cell: all connected cells of the same kind, plus any wilds touching
 *   the group (wilds act as bridges but the fill never continues into another kind).
 * - Wild cell: for each kind 0–4, the group it would form; the largest wins,
 *   ties → lowest kind id. If no non-wild neighbour kind is reachable, the
 *   wild-only group is returned.
 * - Empty / out of range: [].
 * @returns {number[]} sorted ascending
 */
export function groupAt(grid, i) {
  if (!grid || !inBounds(grid, i)) return [];
  const v = grid.cells[i];
  if (v === EMPTY || v == null) return [];
  if (v !== WILD) return flood(grid, i, v);

  let best = null;
  for (let kind = 0; kind < KINDS; kind++) {
    const g = flood(grid, i, kind);
    // Only count kinds that actually appear in the group (otherwise it is the
    // wild-only group again, which we handle below).
    if (!g.some((j) => grid.cells[j] === kind)) continue;
    if (!best || g.length > best.length) best = g;
  }
  return best || flood(grid, i, WILD);
}

/**
 * Every non-empty cell assigned to exactly one group (each length ≥ 1).
 * Wilds are claimed by the first group (in index order) that reaches them.
 * @returns {number[][]}
 */
export function allGroups(grid) {
  const groups = [];
  const seen = new Set();
  for (let i = 0; i < grid.cells.length; i++) {
    if (grid.cells[i] === EMPTY || seen.has(i)) continue;
    // A wild may be reachable from several kinds; it belongs to the first
    // group that claimed it, so drop already-seen cells from later groups.
    const g = groupAt(grid, i).filter((j) => !seen.has(j));
    for (const j of g) seen.add(j);
    groups.push(g);
  }
  return groups;
}

/**
 * The largest tappable group (length ≥ 2), considering what each cell would
 * clear if tapped (so a wild's best option counts). Ties → lowest start index.
 * @returns {number[]|null}
 */
export function bestGroup(grid) {
  let best = null;
  for (let i = 0; i < grid.cells.length; i++) {
    if (grid.cells[i] === EMPTY) continue;
    const g = groupAt(grid, i);
    if (g.length >= 2 && (!best || g.length > best.length)) best = g;
  }
  return best;
}

/** Pure: new grid with the given indices set to EMPTY. */
export function clearCells(grid, indices) {
  const out = copyGrid(grid);
  for (const i of indices) if (inBounds(out, i)) out.cells[i] = EMPTY;
  return out;
}

/** Pure: new grid with cell i set to kind. */
export function setCell(grid, i, kind) {
  const out = copyGrid(grid);
  if (inBounds(out, i)) out.cells[i] = kind;
  return out;
}

/**
 * Gravity. In each column the non-empty cells fall straight down, keeping
 * their order; the empties left at the top are refilled via spawnKind(rng)
 * (default: a random flower kind 0–4). Spawn order is deterministic: columns
 * left→right, rows top→down.
 * @returns {{ grid, moves: {from:number,to:number}[], spawned: number[] }}
 */
export function collapse(grid, rng, spawnKind = (r) => r.int(KINDS)) {
  const { cols, rows } = grid;
  const out = copyGrid(grid);
  const moves = [];
  const spawned = [];
  for (let col = 0; col < cols; col++) {
    let write = rows - 1;
    for (let row = rows - 1; row >= 0; row--) {
      const from = row * cols + col;
      const v = grid.cells[from];
      if (v === EMPTY) continue;
      const to = write * cols + col;
      if (to !== from) {
        moves.push({ from, to });
        out.cells[to] = v;
        out.cells[from] = EMPTY;
      }
      write--;
    }
    // Rows 0..write are now empty: refill from the top.
    for (let row = 0; row <= write; row++) {
      const i = row * cols + col;
      out.cells[i] = spawnKind(rng);
      spawned.push(i);
    }
  }
  return { grid: out, moves, spawned };
}

/** True if the group contains every row of at least one column. */
export function isFullColumn(grid, group) {
  if (!group || group.length < grid.rows) return false;
  const set = new Set(group);
  for (let col = 0; col < grid.cols; col++) {
    let full = true;
    for (let row = 0; row < grid.rows; row++) {
      if (!set.has(row * grid.cols + col)) {
        full = false;
        break;
      }
    }
    if (full) return true;
  }
  return false;
}
