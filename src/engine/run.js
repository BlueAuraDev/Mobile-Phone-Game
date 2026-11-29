/**
 * run.js — the Bloom Run state machine. Pure, reducer-style.
 *
 * `newRun(opts)` builds a state; `step(state, action)` returns
 * `{ state, events }`. The input state is never mutated. All randomness goes
 * through the rng snapshot stored in `state.rng` (rebuilt inside step, saved
 * back at the end), so a state is a complete, JSON-serialisable save.
 *
 * Phases: 'play' | 'draft' | 'replace' | 'won' (run won: Full Bloom) | 'ended'
 * (season ended). Zen mode never leaves 'play'.
 *
 * Zen note: the contract wants moves/target = Infinity in zen. Infinity is not
 * JSON-serialisable (it becomes null), so step() re-normalises a zen state's
 * moves/target to Infinity on entry; nothing in zen ever reads them anyway.
 *
 * Extra state fields beyond the contract list (all serialisable):
 *   gentle            boolean — "Gentle soil" (targets ×0.9) for this run
 *   unlockedCharmIds  string[] — the draft pool for this run
 *   pendingCharm      string|null — incoming charm while phase === 'replace'
 *   carriedIn         number — Mulch score carried into the current board (so
 *                     Seed Bank never counts the same points twice)
 *
 * Dead boards: a grid with no tappable group (and no Compost singleton move)
 * is reshuffled deterministically through the run rng, at board start and
 * after every clear, so Zen can be tapped forever and a Season board can
 * always be won or lost. The UI receives `{ type:'reshuffle', cells, from }`.
 * The additive action `{ type:'reshuffle' }` lets a controller repair a run
 * saved by an older build; it is invalid unless the board really is dead.
 */

import { makeRng } from './rng.js';
import {
  KINDS, WILD, EMPTY,
  makeGrid, groupAt, bestGroup as bestGroupOf, clearCells, collapse, setCell, isFullColumn,
} from './grid.js';
import { CHARMS, draftOptions, applyScore, resolveCharms } from './charms.js';

export const BOARDS_PER_RUN = 8;
export const MOVES_PER_BOARD = 10;
export const SLOTS = 5;
export const DRAFT_SIZE = 3;
export const SEEDS_PER_MOVE = 5;
export const FULL_BLOOM_SEEDS = 200;
export const BLOOM_SIZE = 6;
/** Flat seeds for clearing any board, so a win on the last move never reads "+0". */
export const BOARD_CLEAR_SEEDS = 5;

/**
 * Seeds paid for clearing a board (before Seed Bank): the flat
 * BOARD_CLEAR_SEEDS plus one payment per leftover move. Thrift raises
 * seedsPerMove to 10. Shared with the UI so charm examples quote the same
 * totals the board-cleared card shows.
 */
export function boardClearSeeds(leftoverMoves, seedsPerMove = SEEDS_PER_MOVE) {
  return BOARD_CLEAR_SEEDS + Math.max(0, leftoverMoves) * seedsPerMove;
}
/** Max attempts to shuffle a dead board before falling back to a fresh grid. */
const RESHUFFLE_TRIES = 25;

/** Ids of the 12 starter charms (unlockSeeds 0). */
const STARTER_IDS = CHARMS.filter((c) => c.unlockSeeds === 0).map((c) => c.id);

/**
 * Target score for a board.
 * @param {number} boardIndex 0-based
 * @param {boolean} gentle Gentle soil (×0.9)
 * @param {number} targetMult product of charm boardStart targetMults
 */
export function targetFor(boardIndex, gentle = false, targetMult = 1) {
  const base = Math.round(300 * Math.pow(1.45, boardIndex));
  return Math.round(base * (gentle ? 0.9 : 1) * (targetMult || 1));
}

/**
 * Start a new run.
 * @param {{ seed?: string|number, mode?: 'season'|'daily'|'zen', unlockedCharmIds?: string[], gentle?: boolean }} opts
 */
export function newRun({ seed = 'bloom', mode = 'season', unlockedCharmIds, gentle = false } = {}) {
  const rng = makeRng(seed);
  const s = {
    mode: mode === 'zen' || mode === 'daily' ? mode : 'season',
    seed,
    rng: rng.state(),
    boardIndex: 0,
    grid: null,
    moves: 0,
    score: 0,
    target: 0,
    totalScore: 0,
    seeds: 0,
    charms: [],
    draft: null,
    phase: 'play',
    boardMoveIndex: 0,
    lastK: 0,
    maxKThisBoard: 0,
    pollenCounter: 0,
    carryScore: 0,
    bestGroup: 0,
    stats: { clears: 0, blooms: 0 },
    gentle: mode === 'zen' ? false : !!gentle,
    unlockedCharmIds: Array.isArray(unlockedCharmIds) ? unlockedCharmIds.slice() : STARTER_IDS.slice(),
    pendingCharm: null,
    carriedIn: 0,
  };
  startBoard(s, rng, 0, []);
  s.rng = rng.state();
  return s;
}

/**
 * Apply an action. Never throws: an invalid or stale action returns the same
 * state object with a single `invalid` event.
 * @param {object} state
 * @param {{type:string}} action
 * @returns {{ state: object, events: object[] }}
 */
export function step(state, action) {
  const invalid = () => ({
    state,
    events: [{ type: 'invalid', index: action && Number.isInteger(action.index) ? action.index : null }],
  });
  try {
    if (!state || !action || typeof action.type !== 'string') return invalid();
    const s = cloneState(state);
    const rng = makeRng.from(s.rng);
    const events = [];
    let ok = false;
    switch (action.type) {
      case 'tap': ok = doTap(s, rng, action.index, events); break;
      case 'pickCharm': ok = doPickCharm(s, rng, action.id, events); break;
      case 'skipDraft': ok = doSkipDraft(s, rng, events); break;
      case 'replaceCharm': ok = doReplaceCharm(s, rng, action.outId, action.inId, events); break;
      case 'nextBoard': ok = doNextBoard(s, rng, events); break;
      case 'reshuffle': ok = doReshuffle(s, rng, events); break;
      default: ok = false;
    }
    if (!ok) return invalid();
    s.rng = rng.state();
    return { state: s, events };
  } catch {
    return invalid();
  }
}

/**
 * Index of a tile in the best available group, or null. Used by Lantern and
 * onboarding. Works in any phase as long as there is a grid.
 */
export function hintIndex(state) {
  const g = hintGroup(state);
  return g ? g[0] : null;
}

/**
 * Every index of the best available group, or null. Additive helper so the
 * onboarding pulse can mark the whole group rather than one tile.
 */
export function hintGroup(state) {
  if (!state || !state.grid || !Array.isArray(state.grid.cells)) return null;
  const g = bestGroupOf(state.grid);
  return g ? g.slice() : null;
}

/**
 * True when the player has at least one legal tap: a group of 2+, or (with
 * Compost held and a move left) a lone non-wild tile to turn Wild.
 * Additive helper, also used by the controller to repair stale saves.
 */
export function hasMove(state) {
  if (!state || !state.grid || !Array.isArray(state.grid.cells)) return false;
  if (bestGroupOf(state.grid)) return true;
  const compost = resolveCharms(state.charms).some((c) => c.hooks.allowSingleton === true);
  const movesLeft = state.mode === 'zen' || !(state.moves <= 0);
  return compost && movesLeft && state.grid.cells.some((v) => v !== WILD && v !== EMPTY);
}

// ── internals ────────────────────────────────────────────────────────────

/** Copy the parts of state we mutate; normalise zen's non-serialisable fields. */
function cloneState(state) {
  const s = {
    ...state,
    grid: state.grid ? { ...state.grid, cells: state.grid.cells.slice() } : null,
    charms: Array.isArray(state.charms) ? state.charms.slice() : [],
    draft: Array.isArray(state.draft) ? state.draft.slice() : null,
    stats: { clears: 0, blooms: 0, ...(state.stats || {}) },
    unlockedCharmIds: Array.isArray(state.unlockedCharmIds) ? state.unlockedCharmIds.slice() : STARTER_IDS.slice(),
  };
  if (s.mode === 'zen') {
    s.moves = Infinity;
    s.target = Infinity;
  }
  return s;
}

/** Held charm definitions for the state. */
function heldCharms(s) {
  return resolveCharms(s.charms);
}

/** Merge the hook patches of every held charm for a given hook name. */
function collectHook(s, hookName, ...args) {
  const out = [];
  for (const c of heldCharms(s)) {
    const fn = c.hooks[hookName];
    if (typeof fn === 'function') {
      const patch = fn(...args);
      if (patch) out.push(patch);
    }
  }
  return out;
}

/**
 * Begin board `boardIndex`: fresh grid, moves, target (with boardStart hooks),
 * carried score from Mulch, per-board counters reset. Emits boardStart.
 */
function startBoard(s, rng, boardIndex, events) {
  s.boardIndex = boardIndex;
  s.grid = makeGrid(rng);
  s.phase = 'play';
  s.draft = null;
  s.pendingCharm = null;
  s.boardMoveIndex = 0;
  s.lastK = 0;
  s.maxKThisBoard = 0;

  if (s.mode === 'zen') {
    s.moves = Infinity;
    s.target = Infinity;
    s.score = 0;
    s.carryScore = 0;
  } else {
    let movesDelta = 0;
    let targetMult = 1;
    for (const p of collectHook(s, 'boardStart', s)) {
      if (typeof p.movesDelta === 'number') movesDelta += p.movesDelta;
      if (typeof p.targetMult === 'number') targetMult *= p.targetMult;
    }
    s.moves = Math.max(1, MOVES_PER_BOARD + movesDelta);
    s.target = targetFor(boardIndex, s.gentle, targetMult);
    s.score = s.carryScore || 0; // Mulch carry-over
    s.carriedIn = s.score;
    s.carryScore = 0;
  }
  events.push({ type: 'boardStart', boardIndex, target: s.target, moves: s.moves });
  ensureTappable(s, rng, events);
}

/**
 * Reshuffle a dead board (no legal tap) deterministically: permute the
 * existing tiles via the rng until a group of 2+ exists, falling back to a
 * fresh grid after RESHUFFLE_TRIES. Emits `reshuffle` with the new cells and
 * the dead cells it replaced (`from`, so the UI can paint the dead board
 * before fading it out). No-op when the player still has a move. Returns
 * true if it reshuffled.
 */
function ensureTappable(s, rng, events) {
  if (s.phase !== 'play' || !s.grid || hasMove(s)) return false;
  const from = s.grid.cells.slice();
  let cells = s.grid.cells;
  let tries = 0;
  do {
    cells = rng.shuffle(cells);
    tries += 1;
  } while (!bestGroupOf({ ...s.grid, cells }) && tries < RESHUFFLE_TRIES);
  s.grid = { ...s.grid, cells };
  if (!bestGroupOf(s.grid)) s.grid = makeGrid(rng); // practically unreachable
  events.push({ type: 'reshuffle', cells: s.grid.cells.slice(), from });
  return true;
}

/**
 * Handle { type:'reshuffle' }: only valid while playing a board that has no
 * legal move (a save written before dead-board handling existed). A live
 * board is never reshuffled on request, so this cannot be used to fish for
 * a better grid.
 */
function doReshuffle(s, rng, events) {
  if (s.phase !== 'play' || !s.grid) return false;
  return ensureTappable(s, rng, events);
}

/** Seed Bank: +1 seed per 50 points scored on this board (Mulch carry excluded). */
function seedBankSeeds(s) {
  let seedsPer50 = 0;
  for (const c of heldCharms(s)) if (typeof c.hooks.seedsPer50 === 'number') seedsPer50 += c.hooks.seedsPer50;
  if (!seedsPer50) return 0;
  const scored = Math.max(0, (s.score || 0) - (s.carriedIn || 0));
  return Math.floor(scored / 50) * seedsPer50;
}

/**
 * Finish the run (win or loss): add floor(totalScore/100) seeds. On a loss the
 * final board was never "won", so Seed Bank pays out for its points here
 * (a win already paid them in winBoard).
 */
function finishRun(s, won, events) {
  if (won) s.seeds += FULL_BLOOM_SEEDS;
  else s.seeds += seedBankSeeds(s);
  s.seeds += Math.floor(s.totalScore / 100);
  s.phase = won ? 'won' : 'ended';
  s.draft = null;
  s.pendingCharm = null;
  events.push({ type: won ? 'runWon' : 'runEnded', seeds: s.seeds });
}

/** Board won: convert leftover moves to seeds, apply boardWin hooks, open the draft. */
function winBoard(s, rng, events) {
  let seedsPerMove = SEEDS_PER_MOVE;
  let carry = 0;
  for (const p of collectHook(s, 'boardWin', s)) {
    if (typeof p.seedsPerMove === 'number') seedsPerMove = Math.max(seedsPerMove, p.seedsPerMove);
    if (typeof p.carryScore === 'number') carry += p.carryScore;
  }
  // Every board awards seeds (DESIGN.md → Reward): a flat BOARD_CLEAR_SEEDS,
  // plus leftover moves, plus Seed Bank.
  const leftoverMoves = Math.max(0, s.moves);
  const seedsEarned = boardClearSeeds(leftoverMoves, seedsPerMove) + seedBankSeeds(s);
  s.seeds += seedsEarned;
  s.carryScore = carry;
  events.push({ type: 'boardWon', boardIndex: s.boardIndex, seedsEarned, leftoverMoves });

  if (s.boardIndex >= BOARDS_PER_RUN - 1) {
    finishRun(s, true, events);
    return;
  }
  const options = draftOptions(rng, s.charms, s.unlockedCharmIds, DRAFT_SIZE);
  if (options.length === 0) {
    // Nothing left to draft: go straight on.
    startBoard(s, rng, s.boardIndex + 1, events);
    return;
  }
  s.phase = 'draft';
  s.draft = options;
  events.push({ type: 'draft', options: options.slice() });
}

/** Pick a random index satisfying `pred`, or -1. Deterministic via rng. */
function randomCell(grid, rng, pred) {
  const candidates = [];
  for (let i = 0; i < grid.cells.length; i++) if (pred(grid.cells[i], i)) candidates.push(i);
  return candidates.length ? rng.pick(candidates) : -1;
}

/** Handle { type:'tap', index }. Returns false when the action is invalid. */
function doTap(s, rng, index, events) {
  if (s.phase !== 'play' || !s.grid) return false;
  if (!Number.isInteger(index) || index < 0 || index >= s.grid.cells.length) return false;
  const cell = s.grid.cells[index];
  if (cell === EMPTY || cell == null) return false;

  const group = groupAt(s.grid, index);
  const held = heldCharms(s);

  if (group.length < 2) {
    // Compost: a lone non-wild tile becomes Wild for the cost of a move.
    const compost = held.some((c) => c.hooks.allowSingleton === true);
    if (!compost || cell === WILD || s.moves <= 0) return false;
    s.grid = setCell(s.grid, index, WILD);
    if (s.mode !== 'zen') s.moves -= 1;
    events.push({ type: 'wild', index });
    if (s.mode !== 'zen' && s.moves <= 0 && s.score < s.target) finishRun(s, false, events);
    else ensureTappable(s, rng, events);
    return true;
  }

  // ── Score the clear ──
  const k = group.length;
  const kindsInGroup = new Set(group.map((i) => s.grid.cells[i]));
  let kind = WILD;
  for (const v of kindsInGroup) if (v !== WILD) { kind = v; break; }
  const ctx = {
    k,
    kind,
    kindsInGroup,
    isFullColumn: isFullColumn(s.grid, group),
    boardMoveIndex: s.boardMoveIndex,
    lastK: s.lastK,
    maxKThisBoard: s.maxKThisBoard,
    charmCount: s.charms.length,
    indices: group,
  };
  const { points, breakdown } = applyScore(ctx, held);
  const bloom = k >= BLOOM_SIZE;

  s.score += points;
  s.totalScore += points;
  s.stats.clears += 1;
  if (bloom) s.stats.blooms += 1;
  if (k > s.bestGroup) s.bestGroup = k;
  if (s.mode !== 'zen') s.moves -= 1;
  s.boardMoveIndex += 1;
  s.pollenCounter += 1;
  s.lastK = k;
  if (k > s.maxKThisBoard) s.maxKThisBoard = k;

  events.push({ type: 'clear', indices: group.slice(), points, breakdown, k, kind, bloom, at: index });

  // ── onClear hooks ──
  let movesDelta = 0;
  let plantWild = false;
  let shuffleOne = false;
  let spawnWildInCleared = false;
  for (const p of collectHook(s, 'onClear', ctx, s)) {
    if (typeof p.movesDelta === 'number') movesDelta += p.movesDelta;
    if (p.plantWild) plantWild = true;
    if (p.shuffleOne) shuffleOne = true;
    if (p.spawnWildInCleared) spawnWildInCleared = true;
  }
  if (s.mode !== 'zen' && movesDelta) s.moves += movesDelta;

  // ── Clear + gravity ──
  const collapsed = collapse(clearCells(s.grid, group), rng);
  s.grid = collapsed.grid;
  events.push({ type: 'fall', moves: collapsed.moves, spawned: collapsed.spawned.slice() });

  // Bumblebee: one of the freshly spawned tiles (the "cleared area") becomes Wild.
  if (spawnWildInCleared && collapsed.spawned.length) {
    const i = rng.pick(collapsed.spawned);
    s.grid = setCell(s.grid, i, WILD);
    events.push({ type: 'wild', index: i });
  }
  // Pollen: a random non-wild tile anywhere becomes Wild.
  if (plantWild) {
    const i = randomCell(s.grid, rng, (v) => v !== WILD && v !== EMPTY);
    if (i >= 0) {
      s.grid = setCell(s.grid, i, WILD);
      events.push({ type: 'wild', index: i });
    }
  }
  // Gust: a random non-wild tile changes to a different colour.
  if (shuffleOne) {
    const i = randomCell(s.grid, rng, (v) => v !== WILD && v !== EMPTY);
    if (i >= 0) {
      const newKind = (s.grid.cells[i] + 1 + rng.int(KINDS - 1)) % KINDS;
      s.grid = setCell(s.grid, i, newKind);
      events.push({ type: 'shuffle', index: i, kind: newKind });
    }
  }

  // ── Win / lose ──
  if (s.mode !== 'zen' && s.score >= s.target) {
    winBoard(s, rng, events); // startBoard (if reached) checks the new grid itself
  } else if (s.mode !== 'zen' && s.moves <= 0) {
    finishRun(s, false, events);
  } else {
    ensureTappable(s, rng, events); // never leave the player with nothing to tap
  }
  return true;
}

/** Handle { type:'pickCharm', id }. */
function doPickCharm(s, rng, id, events) {
  if (s.phase !== 'draft' || !Array.isArray(s.draft) || !s.draft.includes(id)) return false;
  if (s.charms.includes(id)) return false;
  if (s.charms.length < SLOTS) {
    s.charms.push(id);
    startBoard(s, rng, s.boardIndex + 1, events);
    return true;
  }
  // Slots full: ask the player which charm to replace (or skip).
  s.phase = 'replace';
  s.pendingCharm = id;
  s.draft = null;
  events.push({ type: 'replace', incoming: id });
  return true;
}

/** Handle { type:'skipDraft' } in 'draft' or 'replace'. */
function doSkipDraft(s, rng, events) {
  if (s.phase !== 'draft' && s.phase !== 'replace') return false;
  startBoard(s, rng, s.boardIndex + 1, events);
  return true;
}

/** Handle { type:'replaceCharm', outId, inId }. */
function doReplaceCharm(s, rng, outId, inId, events) {
  if (s.phase !== 'replace' || !s.pendingCharm) return false;
  if (inId !== s.pendingCharm) return false;
  const at = s.charms.indexOf(outId);
  if (at < 0) return false;
  s.charms[at] = inId;
  startBoard(s, rng, s.boardIndex + 1, events);
  return true;
}

/**
 * Handle { type:'nextBoard' }. The draft auto-advances, so this is only valid
 * as an explicit "move on without taking anything" while a draft or replace
 * prompt is open (equivalent to skipDraft). In 'won' / 'ended' the run is over
 * and the UI starts a new run instead, so it is invalid there.
 */
function doNextBoard(s, rng, events) {
  return doSkipDraft(s, rng, events);
}
