/**
 * board.js — flower board with blockers.
 *
 * Cell: { f, weed, stone, frost }
 *   f     flower kind 0–4, or null when the cell holds no flower
 *   weed  0 none, 1–2 hits left (occupies the cell, no flower)
 *   stone 0 none, 1–2 hits left (occupies the cell, no flower)
 *   frost 0 none, 1 frozen flower (still matchable)
 *
 * Weeds and stones never match. A clear damages each adjacent blocker once
 * and thaws adjacent frost. Frost on a cleared flower leaves with it.
 * Blockers stay put; flowers fall inside the gaps between them. Only the
 * open top of a column grows new flowers.
 */

export const COLS = 6;
export const ROWS = 7;
export const KINDS = 5;

export function idx(row, col, cols = COLS) {
  return row * cols + col;
}

export function rowOf(i, cols = COLS) {
  return Math.floor(i / cols);
}

export function colOf(i, cols = COLS) {
  return i % cols;
}

export function emptyCell() {
  return { f: null, weed: 0, stone: 0, frost: 0 };
}

export function flowerCell(kind, frost = 0) {
  return { f: kind, weed: 0, stone: 0, frost: frost ? 1 : 0 };
}

export function isBlocker(cell) {
  return !!cell && (cell.weed > 0 || cell.stone > 0);
}

export function cloneBoard(board) {
  return {
    cols: board.cols,
    rows: board.rows,
    cells: board.cells.map((c) => ({ f: c.f, weed: c.weed, stone: c.stone, frost: c.frost })),
  };
}

function inBounds(board, i) {
  return Number.isInteger(i) && i >= 0 && i < board.cells.length;
}

export function neighbours(board, i) {
  const { cols, rows } = board;
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out = [];
  if (r > 0) out.push(i - cols);
  if (r < rows - 1) out.push(i + cols);
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  return out;
}

/** Connected same-kind flowers, including frosted ones. */
export function groupAt(board, i) {
  if (!inBounds(board, i)) return [];
  const start = board.cells[i];
  if (!start || start.f == null || isBlocker(start)) return [];
  const kind = start.f;
  const seen = new Set([i]);
  const stack = [i];
  while (stack.length) {
    const cur = stack.pop();
    for (const n of neighbours(board, cur)) {
      if (seen.has(n)) continue;
      const cell = board.cells[n];
      if (cell && cell.f === kind && !isBlocker(cell)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export function bestGroup(board) {
  let best = null;
  const seen = new Set();
  for (let i = 0; i < board.cells.length; i++) {
    if (seen.has(i)) continue;
    const g = groupAt(board, i);
    for (const j of g) seen.add(j);
    if (g.length >= 2 && (!best || g.length > best.length)) best = g;
  }
  return best;
}

export function hasMove(board) {
  return bestGroup(board) != null;
}

function spawnKind(rng, kinds) {
  return rng.int(kinds);
}

/**
 * Fill every non-blocker cell with a flower. Blockers are stamped first.
 * layout, when given, is a rows×cols array of kind numbers; blockers overwrite.
 */
export function makeBoard(rng, opts = {}) {
  const cols = opts.cols || COLS;
  const rows = opts.rows || ROWS;
  const kinds = opts.kinds || KINDS;
  const cells = new Array(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    let kind;
    if (opts.layout) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      kind = opts.layout[r][c];
    } else {
      kind = spawnKind(rng, kinds);
    }
    cells[i] = flowerCell(kind);
  }
  const board = { cols, rows, cells };
  stamp(board, opts.weeds, 'weed', 1);
  stamp(board, opts.stones, 'stone', 2);
  stamp(board, opts.frost, 'frost', 1);
  return board;
}

function stamp(board, list, key, hp) {
  if (!list) return;
  for (const [r, c] of list) {
    const i = idx(r, c, board.cols);
    if (!inBounds(board, i)) continue;
    if (key === 'frost') {
      if (!isBlocker(board.cells[i]) && board.cells[i].f != null) board.cells[i].frost = 1;
    } else {
      board.cells[i] = { f: null, weed: key === 'weed' ? hp : 0, stone: key === 'stone' ? hp : 0, frost: 0 };
    }
  }
}

/**
 * Resolve one tap. Returns null when the tap is not a legal group.
 * Does not spend a move; the caller does that.
 */
export function clearGroup(board, index) {
  const group = groupAt(board, index);
  if (group.length < 2) return null;
  const next = cloneBoard(board);
  const kind = next.cells[index].f;
  const cleared = [];
  const collected = [0, 0, 0, 0, 0];
  let weeds = 0;
  let stones = 0;
  let frost = 0;
  const damaged = new Set();

  for (const i of group) {
    const cell = next.cells[i];
    if (cell.frost) frost += 1;
    collected[cell.f] += 1;
    cleared.push(i);
    next.cells[i] = emptyCell();
  }

  const touch = new Set();
  for (const i of group) {
    for (const n of neighbours(next, i)) {
      if (!group.includes(n)) touch.add(n);
    }
  }
  for (const n of touch) {
    if (damaged.has(n)) continue;
    damaged.add(n);
    const cell = next.cells[n];
    if (cell.weed > 0) {
      cell.weed -= 1;
      if (cell.weed <= 0) {
        weeds += 1;
        next.cells[n] = emptyCell();
      }
    } else if (cell.stone > 0) {
      cell.stone -= 1;
      if (cell.stone <= 0) {
        stones += 1;
        next.cells[n] = emptyCell();
      }
    } else if (cell.frost > 0 && cell.f != null) {
      cell.frost = 0;
      frost += 1;
    }
  }

  const k = group.length;
  const points = k * k * 10 + weeds * 40 + stones * 60 + frost * 15;
  return {
    board: next,
    group,
    kind,
    k,
    points,
    collected,
    weeds,
    stones,
    frost,
    bloom: k >= 6,
  };
}

/** Shears: remove one flower, or chip one blocker / frost. */
export function shearAt(board, index) {
  if (!inBounds(board, index)) return null;
  const next = cloneBoard(board);
  const cell = next.cells[index];
  const collected = [0, 0, 0, 0, 0];
  let weeds = 0;
  let stones = 0;
  let frost = 0;
  if (cell.weed > 0) {
    cell.weed -= 1;
    if (cell.weed <= 0) {
      weeds = 1;
      next.cells[index] = emptyCell();
    }
  } else if (cell.stone > 0) {
    cell.stone -= 1;
    if (cell.stone <= 0) {
      stones = 1;
      next.cells[index] = emptyCell();
    }
  } else if (cell.f != null) {
    if (cell.frost) frost = 1;
    collected[cell.f] = 1;
    next.cells[index] = emptyCell();
  } else {
    return null;
  }
  return { board: next, collected, weeds, stones, frost, points: 20 };
}

/**
 * Gravity with blockers. Flowers keep order inside each open segment.
 * New flowers grow only in the top segment, and only when row 0 is open.
 */
export function collapse(board, rng, kinds = KINDS) {
  const { cols, rows } = board;
  const next = cloneBoard(board);
  const moves = [];
  const spawned = [];

  for (let col = 0; col < cols; col++) {
    let segmentBottom = rows - 1;
    for (let row = rows - 1; row >= -1; row--) {
      const blocked = row >= 0 && isBlocker(board.cells[row * cols + col]);
      if (row >= 0 && !blocked) continue;
      // Segment is rows (row+1) .. segmentBottom, or the whole column when row === -1.
      const top = row + 1;
      const flowers = [];
      for (let r = segmentBottom; r >= top; r--) {
        const i = r * cols + col;
        const cell = board.cells[i];
        if (cell.f != null && !isBlocker(cell)) flowers.push({ from: i, cell: { ...cell } });
      }
      let write = segmentBottom;
      for (const item of flowers) {
        const to = write * cols + col;
        next.cells[to] = item.cell;
        if (to !== item.from) moves.push({ from: item.from, to, f: item.cell.f, frost: item.cell.frost });
        write--;
      }
      for (let r = write; r >= top; r--) {
        next.cells[r * cols + col] = emptyCell();
      }
      // Spawn only in the top segment, and only if the column mouth is open.
      if (row === -1) {
        for (let r = write; r >= top; r--) {
          const i = r * cols + col;
          const kind = spawnKind(rng, kinds);
          next.cells[i] = flowerCell(kind);
          spawned.push({ i, f: kind });
        }
      }
      segmentBottom = row - 1;
    }
  }
  return { board: next, moves, spawned };
}

/** Reshuffle flowers in place. Blockers stay. Tries to leave a legal move. */
export function reshuffle(board, rng, kinds = KINDS) {
  const next = cloneBoard(board);
  const slots = [];
  const kindsOnBoard = [];
  for (let i = 0; i < next.cells.length; i++) {
    const cell = next.cells[i];
    if (cell.f != null && !isBlocker(cell)) {
      slots.push(i);
      kindsOnBoard.push(cell.f);
    }
  }
  for (let attempt = 0; attempt < 24; attempt++) {
    const shuffled = rng.shuffle(kindsOnBoard);
    slots.forEach((i, n) => {
      next.cells[i].f = shuffled[n];
    });
    if (hasMove(next)) return next;
  }
  // Last resort: paint a pair so the board is never stuck.
  if (slots.length >= 2) {
    next.cells[slots[0]].f = 0;
    const n = neighbours(next, slots[0]).find((j) => slots.includes(j));
    if (n != null) next.cells[n].f = 0;
  }
  return next;
}

export function countBlockers(board) {
  let weeds = 0;
  let stones = 0;
  let frost = 0;
  for (const cell of board.cells) {
    if (cell.weed > 0) weeds += 1;
    if (cell.stone > 0) stones += 1;
    if (cell.frost > 0) frost += 1;
  }
  return { weeds, stones, frost };
}
