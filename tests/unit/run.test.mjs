import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WILD, EMPTY, idx } from '../../src/engine/grid.js';
import {
  BOARDS_PER_RUN, MOVES_PER_BOARD, SLOTS, FULL_BLOOM_SEEDS, BOARD_CLEAR_SEEDS, SEEDS_PER_MOVE,
  boardClearSeeds, targetFor, newRun, step, hintIndex, hintGroup, hasMove,
} from '../../src/engine/run.js';
import { bestGroup } from '../../src/engine/grid.js';
import { gridFrom, uniformGrid, noGroupsGrid } from './helpers.mjs';

const STARTERS = ['sun', 'rain', 'honey', 'dusk', 'luck', 'hive', 'roots', 'echo', 'thrift', 'compost', 'ladybird', 'trellis'];
const ALL = [...STARTERS, 'pollen', 'moon', 'bee', 'frost', 'sprinkler', 'mulch', 'rainbow', 'gust', 'lantern', 'seedbank', 'twin', 'meadow'];

const types = (events) => events.map((e) => e.type);
const find = (events, type) => events.find((e) => e.type === type);

/** A fresh run with an overridden grid / fields, so scenarios are exact. */
function scenario(over = {}, opts = {}) {
  const s = newRun({ seed: 'scenario', unlockedCharmIds: ALL, ...opts });
  return { ...s, ...over };
}

/** A grid with exactly one group: a 2-tile pair at the bottom-left; everything else singleton. */
function pairGrid() {
  const g = noGroupsGrid();
  g.cells[idx(6, 0)] = 0;
  g.cells[idx(6, 1)] = 0;
  // make sure neighbours of the pair are not 0
  for (const i of [idx(5, 0), idx(5, 1), idx(6, 2)]) if (g.cells[i] === 0) g.cells[i] = 3;
  return g;
}

/** Play the hint until the board is won (or something else happens). */
function playUntil(state, pred, max = 200) {
  let s = state;
  let all = [];
  for (let i = 0; i < max; i++) {
    const h = hintIndex(s);
    if (h == null) break;
    const r = step(s, { type: 'tap', index: h });
    s = r.state;
    all = all.concat(r.events);
    if (pred(s, r.events)) return { state: s, events: all };
  }
  return { state: s, events: all };
}

// ── constants & targets ──────────────────────────────────────────────────

test('constants', () => {
  assert.equal(BOARDS_PER_RUN, 8);
  assert.equal(MOVES_PER_BOARD, 10);
  assert.equal(SLOTS, 5);
  assert.equal(FULL_BLOOM_SEEDS, 200);
});

test('targetFor follows round(300*1.45^n), Gentle soil ×0.9, targetMult', () => {
  const expected = [300, 435, 631, 915, 1326, 1923, 2788, 4043];
  for (let n = 0; n < 8; n++) assert.equal(targetFor(n), expected[n], `board ${n}`);
  assert.equal(targetFor(0, true), 270);
  assert.equal(targetFor(1, true), Math.round(435 * 0.9));
  assert.equal(targetFor(1, false, 0.85), Math.round(435 * 0.85));
  assert.equal(targetFor(1, true, 0.85), Math.round(435 * 0.9 * 0.85));
});

// ── newRun ───────────────────────────────────────────────────────────────

test('newRun builds a full, serialisable season state', () => {
  const s = newRun({ seed: 'abc' });
  assert.equal(s.mode, 'season');
  assert.equal(s.seed, 'abc');
  assert.equal(s.phase, 'play');
  assert.equal(s.boardIndex, 0);
  assert.equal(s.moves, 10);
  assert.equal(s.target, 300);
  assert.equal(s.score, 0);
  assert.equal(s.totalScore, 0);
  assert.equal(s.seeds, 0);
  assert.deepEqual(s.charms, []);
  assert.equal(s.draft, null);
  assert.deepEqual(s.stats, { clears: 0, blooms: 0 });
  assert.equal(s.grid.cells.length, 42);
  assert.ok(s.grid.cells.every((v) => v >= 0 && v < 5));
  assert.equal(typeof s.rng.a, 'number', 'rng snapshot, not an rng object');
  assert.deepEqual(s.unlockedCharmIds, STARTERS, 'defaults to the starters');
  // Exact JSON round trip.
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  // Same seed → identical state.
  assert.deepEqual(newRun({ seed: 'abc' }), s);
  assert.notDeepEqual(newRun({ seed: 'xyz' }).grid, s.grid);
});

test('newRun gentle: targets ×0.9 on every board', () => {
  const s = newRun({ seed: 'g', gentle: true });
  assert.equal(s.gentle, true);
  assert.equal(s.target, 270);
  // Win board 1 and skip the draft; board 2 target must also be gentle.
  const won = step({ ...s, grid: uniformGrid(0) }, { type: 'tap', index: 0 });
  assert.equal(won.state.phase, 'draft');
  const next = step(won.state, { type: 'skipDraft' });
  assert.equal(next.state.target, Math.round(435 * 0.9));
});

test('newRun daily mode keeps the seed string and plays like season', () => {
  const s = newRun({ seed: '2026-11-29', mode: 'daily' });
  assert.equal(s.mode, 'daily');
  assert.equal(s.seed, '2026-11-29');
  assert.equal(s.target, 300);
  assert.deepEqual(newRun({ seed: '2026-11-29', mode: 'daily' }).grid, s.grid);
});

// ── tap: scoring & gravity ───────────────────────────────────────────────

test('tap on a valid group: clear + fall events, score, moves, stats; input state untouched', () => {
  const s = scenario({ grid: pairGrid() });
  const frozen = JSON.stringify(s);
  const { state: s2, events } = step(s, { type: 'tap', index: idx(6, 0) });
  assert.equal(JSON.stringify(s), frozen, 'pure');
  assert.deepEqual(types(events), ['clear', 'fall']);
  const clear = find(events, 'clear');
  assert.deepEqual(clear.indices, [idx(6, 0), idx(6, 1)]);
  assert.equal(clear.k, 2);
  assert.equal(clear.kind, 0);
  assert.equal(clear.points, 40);
  assert.equal(clear.bloom, false);
  assert.equal(clear.at, idx(6, 0));
  assert.deepEqual(clear.breakdown, []);
  assert.equal(s2.score, 40);
  assert.equal(s2.totalScore, 40);
  assert.equal(s2.moves, 9);
  assert.equal(s2.boardMoveIndex, 1);
  assert.equal(s2.lastK, 2);
  assert.equal(s2.maxKThisBoard, 2);
  assert.equal(s2.bestGroup, 2);
  assert.equal(s2.pollenCounter, 1);
  assert.deepEqual(s2.stats, { clears: 1, blooms: 0 });
  assert.equal(s2.phase, 'play');
  const fall = find(events, 'fall');
  // Both cleared columns gain exactly one spawned tile at the top; the six tiles above fall.
  assert.equal(fall.spawned.length, 2);
  assert.deepEqual(fall.spawned, [idx(0, 0), idx(0, 1)]);
  assert.equal(fall.moves.length, 12);
  assert.ok(s2.grid.cells.every((v) => v !== EMPTY));
  assert.notEqual(s2.rng.a, s.rng.a, 'rng advanced and stored');
});

test('tap on a singleton (no Compost) is invalid and costs nothing', () => {
  const s = scenario({ grid: noGroupsGrid() });
  const { state: s2, events } = step(s, { type: 'tap', index: 7 });
  assert.equal(s2, s, 'same state object');
  assert.deepEqual(events, [{ type: 'invalid', index: 7 }]);
});

test('tapping a wild clears its best neighbouring kind', () => {
  const g = noGroupsGrid();
  // Place a wild at (3,3) with two 2s to its right → group of 3 (W + 2 + 2).
  g.cells[idx(3, 3)] = WILD;
  g.cells[idx(3, 4)] = 2;
  g.cells[idx(3, 5)] = 2;
  for (const i of [idx(2, 3), idx(4, 3), idx(3, 2), idx(2, 4), idx(4, 4), idx(2, 5), idx(4, 5)]) if (g.cells[i] === 2) g.cells[i] = 4;
  const { events } = step(scenario({ grid: g }), { type: 'tap', index: idx(3, 3) });
  const clear = find(events, 'clear');
  assert.equal(clear.k, 3);
  assert.equal(clear.kind, 2, 'dominant kind is the non-wild kind');
  assert.ok(clear.indices.includes(idx(3, 3)));
});

test('bloom flag and stats for a group of 6+', () => {
  const { state, events } = step(scenario({ grid: uniformGrid(3) }), { type: 'tap', index: 0 });
  const clear = find(events, 'clear');
  assert.equal(clear.k, 42);
  assert.equal(clear.bloom, true);
  assert.equal(clear.points, 42 * 42 * 10);
  assert.equal(state.stats.blooms, 1);
  assert.equal(state.bestGroup, 42);
});

// ── win / lose / draft / replace ─────────────────────────────────────────

test('win: reaching the target ends the board, converts leftover moves to 5 seeds each (+5 flat), opens a draft', () => {
  const s = scenario({ grid: uniformGrid(0) });
  const { state, events } = step(s, { type: 'tap', index: 0 });
  assert.deepEqual(types(events), ['clear', 'fall', 'boardWon', 'draft']);
  const won = find(events, 'boardWon');
  assert.equal(BOARD_CLEAR_SEEDS, 5);
  assert.deepEqual(won, { type: 'boardWon', boardIndex: 0, seedsEarned: 50, leftoverMoves: 9 });
  assert.equal(state.seeds, 50);
  assert.equal(state.phase, 'draft');
  assert.equal(state.boardIndex, 0, 'board does not advance until the draft resolves');
  const draft = find(events, 'draft');
  assert.equal(draft.options.length, 3);
  assert.deepEqual(state.draft, draft.options);
  assert.equal(new Set(draft.options).size, 3);
  for (const id of draft.options) assert.ok(ALL.includes(id));
  // Taps during the draft are invalid.
  const r = step(state, { type: 'tap', index: 0 });
  assert.equal(r.state, state);
  assert.equal(r.events[0].type, 'invalid');
});

test('win happens even when it is the last move', () => {
  const s = scenario({ grid: uniformGrid(0), moves: 1 });
  const { state, events } = step(s, { type: 'tap', index: 0 });
  assert.ok(types(events).includes('boardWon'));
  assert.ok(!types(events).includes('runEnded'));
  assert.equal(find(events, 'boardWon').leftoverMoves, 0);
  assert.equal(find(events, 'boardWon').seedsEarned, BOARD_CLEAR_SEEDS, 'every board awards seeds, even on the last move');
  assert.equal(state.phase, 'draft');
});

test('lose: moves hit 0 below target → phase ended, runEnded with seeds incl. floor(totalScore/100)', () => {
  const s = scenario({ grid: pairGrid(), moves: 1, totalScore: 950, seeds: 30, boardIndex: 3, target: 915 });
  const { state, events } = step(s, { type: 'tap', index: idx(6, 0) });
  assert.deepEqual(types(events), ['clear', 'fall', 'runEnded']);
  assert.equal(state.phase, 'ended');
  assert.equal(state.moves, 0);
  assert.equal(state.totalScore, 990);
  assert.equal(state.seeds, 30 + 9);
  assert.deepEqual(find(events, 'runEnded'), { type: 'runEnded', seeds: 39 });
  // Everything afterwards is invalid and leaves the state alone.
  for (const action of [{ type: 'tap', index: 0 }, { type: 'nextBoard' }, { type: 'skipDraft' }, { type: 'pickCharm', id: 'sun' }]) {
    const r = step(state, action);
    assert.equal(r.state, state);
    assert.equal(r.events[0].type, 'invalid');
  }
});

test('draft: pickCharm adds the charm and auto-advances with boardStart', () => {
  const { state: d } = step(scenario({ grid: uniformGrid(1) }), { type: 'tap', index: 0 });
  const id = d.draft[1];
  const { state, events } = step(d, { type: 'pickCharm', id });
  assert.deepEqual(types(events), ['boardStart']);
  assert.deepEqual(find(events, 'boardStart'), { type: 'boardStart', boardIndex: 1, target: 435, moves: 10 });
  assert.deepEqual(state.charms, [id]);
  assert.equal(state.phase, 'play');
  assert.equal(state.boardIndex, 1);
  assert.equal(state.draft, null);
  assert.equal(state.score, 0);
  assert.equal(state.moves, 10);
  assert.equal(state.target, 435);
  assert.equal(state.boardMoveIndex, 0);
  assert.equal(state.lastK, 0);
  assert.equal(state.maxKThisBoard, 0);
  assert.equal(state.totalScore, d.totalScore, 'totalScore carries across boards');
  assert.equal(state.seeds, d.seeds);
  assert.ok(state.grid.cells.every((v) => v >= 0 && v < 5), 'fresh grid');
});

test('draft: picking an id not offered, or a held id, is invalid; skipDraft advances with no charm', () => {
  const { state: d } = step(scenario({ grid: uniformGrid(1) }), { type: 'tap', index: 0 });
  const notOffered = ALL.find((id) => !d.draft.includes(id));
  const bad = step(d, { type: 'pickCharm', id: notOffered });
  assert.equal(bad.state, d);
  assert.equal(bad.events[0].type, 'invalid');
  const { state, events } = step(d, { type: 'skipDraft' });
  assert.deepEqual(types(events), ['boardStart']);
  assert.deepEqual(state.charms, []);
  assert.equal(state.boardIndex, 1);
  assert.equal(state.phase, 'play');
  // nextBoard behaves the same while a draft is open.
  const alt = step(d, { type: 'nextBoard' });
  assert.equal(alt.state.boardIndex, 1);
  assert.equal(alt.state.phase, 'play');
});

test('draft never offers held charms and draws only from the unlocked pool', () => {
  const held = ['sun', 'rain', 'honey', 'dusk'];
  const { state } = step(scenario({ grid: uniformGrid(1), charms: held }, { unlockedCharmIds: STARTERS }), { type: 'tap', index: 0 });
  assert.equal(state.phase, 'draft');
  for (const id of state.draft) {
    assert.ok(!held.includes(id));
    assert.ok(STARTERS.includes(id));
  }
});

test('draft with nothing left to offer skips straight to the next board', () => {
  const held = ['sun', 'rain', 'honey'];
  const { state, events } = step(scenario({ grid: uniformGrid(1), charms: held }, { unlockedCharmIds: held }), { type: 'tap', index: 0 });
  assert.deepEqual(types(events), ['clear', 'fall', 'boardWon', 'boardStart']);
  assert.equal(state.phase, 'play');
  assert.equal(state.boardIndex, 1);
});

test('replace: with 5 slots full, pickCharm enters replace; replaceCharm swaps and advances', () => {
  const held = ['sun', 'rain', 'honey', 'dusk', 'luck'];
  const { state: d } = step(scenario({ grid: uniformGrid(0), charms: held }), { type: 'tap', index: 0 });
  assert.equal(d.phase, 'draft');
  const incoming = d.draft[0];
  const { state: r, events } = step(d, { type: 'pickCharm', id: incoming });
  assert.deepEqual(events, [{ type: 'replace', incoming }]);
  assert.equal(r.phase, 'replace');
  assert.equal(r.pendingCharm, incoming);
  assert.deepEqual(r.charms, held, 'nothing changed yet');
  assert.equal(r.boardIndex, 0);

  // Wrong inId / unknown outId are invalid.
  assert.equal(step(r, { type: 'replaceCharm', outId: 'sun', inId: 'nope' }).state, r);
  assert.equal(step(r, { type: 'replaceCharm', outId: 'trellis', inId: incoming }).state, r);
  assert.equal(step(r, { type: 'tap', index: 0 }).events[0].type, 'invalid');

  const { state, events: ev2 } = step(r, { type: 'replaceCharm', outId: 'honey', inId: incoming });
  assert.deepEqual(types(ev2), ['boardStart']);
  assert.deepEqual(state.charms, ['sun', 'rain', incoming, 'dusk', 'luck']);
  assert.equal(state.charms.length, SLOTS);
  assert.equal(state.phase, 'play');
  assert.equal(state.boardIndex, 1);
  assert.equal(state.pendingCharm, null);
});

test('replace: skipDraft keeps the current five and advances', () => {
  const held = ['sun', 'rain', 'honey', 'dusk', 'luck'];
  const { state: d } = step(scenario({ grid: uniformGrid(0), charms: held }), { type: 'tap', index: 0 });
  const { state: r } = step(d, { type: 'pickCharm', id: d.draft[2] });
  const { state, events } = step(r, { type: 'skipDraft' });
  assert.deepEqual(types(events), ['boardStart']);
  assert.deepEqual(state.charms, held);
  assert.equal(state.boardIndex, 1);
  assert.equal(state.phase, 'play');
});

test('Full Bloom: winning board 8 → runWon, +200 seeds + floor(totalScore/100), phase won', () => {
  const s = scenario({ grid: uniformGrid(2), boardIndex: 7, target: 4043, totalScore: 12000, seeds: 500 });
  const { state, events } = step(s, { type: 'tap', index: 0 });
  assert.deepEqual(types(events), ['clear', 'fall', 'boardWon', 'runWon']);
  const boardSeeds = BOARD_CLEAR_SEEDS + 9 * 5;
  const total = 500 + boardSeeds + 200 + Math.floor((12000 + 17640) / 100);
  assert.equal(state.seeds, total);
  assert.deepEqual(find(events, 'runWon'), { type: 'runWon', seeds: total });
  assert.equal(state.phase, 'won');
  assert.equal(state.draft, null);
  assert.equal(step(state, { type: 'nextBoard' }).state, state);
});

test('a full season can be played start to finish with the hint and always ends cleanly', () => {
  for (const seed of ['run-a', 'run-b', 'run-c']) {
    let s = newRun({ seed, unlockedCharmIds: ALL });
    let guard = 0;
    while (s.phase !== 'won' && s.phase !== 'ended' && guard++ < 2000) {
      if (s.phase === 'play') {
        const h = hintIndex(s);
        assert.ok(h != null, 'a full grid always has a group somewhere');
        s = step(s, { type: 'tap', index: h }).state;
      } else if (s.phase === 'draft') {
        s = step(s, { type: 'pickCharm', id: s.draft[0] }).state;
      } else if (s.phase === 'replace') {
        s = step(s, { type: 'replaceCharm', outId: s.charms[0], inId: s.pendingCharm }).state;
      }
      // Every intermediate state round-trips through JSON.
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
    assert.ok(['won', 'ended'].includes(s.phase), seed);
    assert.ok(s.charms.length <= SLOTS);
  }
});

// ── zen ──────────────────────────────────────────────────────────────────

test('zen: infinite moves and target, no seeds, no draft, never ends; survives JSON round trip', () => {
  let z = newRun({ seed: 'zen', mode: 'zen' });
  assert.equal(z.mode, 'zen');
  assert.equal(z.moves, Infinity);
  assert.equal(z.target, Infinity);
  assert.equal(z.phase, 'play');
  z = JSON.parse(JSON.stringify(z)); // moves/target become null here
  for (let i = 0; i < 120; i++) {
    const h = hintIndex(z);
    assert.ok(h != null);
    const r = step(z, { type: 'tap', index: h });
    z = r.state;
    assert.equal(z.phase, 'play');
    assert.equal(z.moves, Infinity);
    assert.equal(z.target, Infinity);
    assert.equal(z.seeds, 0);
    assert.equal(z.draft, null);
    assert.deepEqual(z.charms, []);
    for (const e of r.events) assert.ok(!['boardWon', 'draft', 'runWon', 'runEnded'].includes(e.type), e.type);
  }
  assert.equal(z.stats.clears, 120);
  assert.ok(z.score > 0);
  // Draft actions are invalid in zen.
  assert.equal(step(z, { type: 'skipDraft' }).events[0].type, 'invalid');
  // A huge score still never wins.
  const huge = step({ ...z, grid: uniformGrid(0) }, { type: 'tap', index: 0 });
  assert.equal(huge.state.phase, 'play');
  assert.deepEqual(types(huge.events), ['clear', 'fall']);
});

// ── never throws ────────────────────────────────────────────────────────

test('step never throws: garbage actions, bad indices, corrupt states', () => {
  const s = scenario();
  const cases = [
    undefined, null, {}, { type: 42 }, { type: 'nope' },
    { type: 'tap' }, { type: 'tap', index: -1 }, { type: 'tap', index: 42 }, { type: 'tap', index: 'a' }, { type: 'tap', index: 1.5 },
    { type: 'pickCharm' }, { type: 'pickCharm', id: 'sun' }, { type: 'skipDraft' }, { type: 'replaceCharm' }, { type: 'nextBoard' },
  ];
  for (const action of cases) {
    const r = step(s, action);
    assert.equal(r.state, s, JSON.stringify(action));
    assert.equal(r.events.length, 1);
    assert.equal(r.events[0].type, 'invalid');
    assert.ok('index' in r.events[0]);
  }
  assert.deepEqual(step(s, { type: 'tap', index: 42 }).events, [{ type: 'invalid', index: 42 }]);
  // Corrupt states.
  for (const bad of [null, undefined, {}, { grid: null, phase: 'play' }, { grid: { cells: 'x' }, phase: 'play', rng: {} }]) {
    const r = step(bad, { type: 'tap', index: 0 });
    assert.equal(r.state, bad);
    assert.equal(r.events[0].type, 'invalid');
  }
});

test('hintGroup returns every index of the best group (hintIndex is its first tile)', () => {
  assert.equal(hintGroup(scenario({ grid: noGroupsGrid() })), null);
  assert.equal(hintGroup(null), null);
  const g = hintGroup(scenario({ grid: pairGrid() }));
  assert.ok(Array.isArray(g) && g.length === 2 && g[0] === idx(6, 0));
  assert.equal(hintGroup(scenario({ grid: uniformGrid(4) })).length, 42);
});

test('hintIndex points at the best group, null when none / no grid', () => {
  assert.equal(hintIndex(scenario({ grid: noGroupsGrid() })), null);
  assert.equal(hintIndex(null), null);
  assert.equal(hintIndex({}), null);
  assert.equal(hintIndex(scenario({ grid: pairGrid() })), idx(6, 0));
  assert.equal(hintIndex(scenario({ grid: uniformGrid(4) })), 0);
});

// ── charm integration in the run ─────────────────────────────────────────

test('Thrift: leftover moves give 10 seeds each (9 → 90, +5 flat)', () => {
  const { state, events } = step(scenario({ grid: uniformGrid(0), charms: ['thrift'] }), { type: 'tap', index: 0 });
  assert.equal(find(events, 'boardWon').seedsEarned, 95);
  assert.equal(state.seeds, 95);
});

test('boardClearSeeds: flat bonus + leftover × rate, shared by the engine and the draft example', () => {
  assert.equal(boardClearSeeds(3), BOARD_CLEAR_SEEDS + 3 * SEEDS_PER_MOVE); // 20, what the card shows
  assert.equal(boardClearSeeds(3, 10), BOARD_CLEAR_SEEDS + 3 * 10);         // 35, the Thrift example
  assert.equal(boardClearSeeds(0), BOARD_CLEAR_SEEDS);
  assert.equal(boardClearSeeds(-2), BOARD_CLEAR_SEEDS, 'never negative');
  // The engine pays exactly this (plus Seed Bank) on a win.
  const plain = step(scenario({ grid: uniformGrid(0) }), { type: 'tap', index: 0 });
  assert.equal(find(plain.events, 'boardWon').seedsEarned, boardClearSeeds(9));
  const thrift = step(scenario({ grid: uniformGrid(0), charms: ['thrift'] }), { type: 'tap', index: 0 });
  assert.equal(find(thrift.events, 'boardWon').seedsEarned, boardClearSeeds(9, 10));
});

test('Mulch: 10% of leftover board score carries into the next board score', () => {
  const { state: d } = step(scenario({ grid: uniformGrid(0), charms: ['mulch'] }), { type: 'tap', index: 0 });
  assert.equal(d.score, 17640);
  assert.equal(d.carryScore, Math.floor((17640 - 300) * 0.1));
  const { state } = step(d, { type: 'skipDraft' });
  assert.equal(state.score, 1734);
  assert.equal(state.carryScore, 0);
  assert.equal(state.totalScore, 17640, 'carry is not double counted in totalScore');
});

test('Seed Bank: +1 seed per 50 board points on top of leftover-move seeds', () => {
  const { state, events } = step(scenario({ grid: uniformGrid(0), charms: ['seedbank'] }), { type: 'tap', index: 0 });
  assert.equal(find(events, 'boardWon').seedsEarned, 50 + Math.floor(17640 / 50));
  assert.equal(state.seeds, 50 + 352);
});

test('Seed Bank also pays for points scored on the board the season ends on', () => {
  // Last move, pair clear (40 points) on a board already at 1200 points → 1240 / 50 = 24 seeds.
  const s = scenario({ grid: pairGrid(), charms: ['seedbank'], moves: 1, score: 1200, totalScore: 3000, seeds: 10, target: 9999 });
  const { state, events } = step(s, { type: 'tap', index: idx(6, 0) });
  assert.equal(state.phase, 'ended');
  assert.equal(state.seeds, 10 + 24 + Math.floor(3040 / 100));
  assert.equal(find(events, 'runEnded').seeds, state.seeds);
});

test('Seed Bank ignores score carried in by Mulch (no double counting)', () => {
  const { state: d } = step(scenario({ grid: uniformGrid(0), charms: ['mulch', 'seedbank'] }), { type: 'tap', index: 0 });
  const { state: b2 } = step(d, { type: 'skipDraft' });
  assert.equal(b2.score, 1734, 'Mulch carry arrives as board score');
  assert.equal(b2.carriedIn, 1734);
  // Win board 2 at once with a full-grid clear: Seed Bank counts only the new 17640 points.
  const { events } = step({ ...b2, grid: uniformGrid(1) }, { type: 'tap', index: 0 });
  assert.equal(find(events, 'boardWon').seedsEarned, 50 + Math.floor(17640 / 50));
});

test('Sprinkler + Meadow apply at boardStart: 11 moves, target ×0.85', () => {
  const { state: d } = step(scenario({ grid: uniformGrid(0), charms: ['sprinkler', 'meadow'] }), { type: 'tap', index: 0 });
  const { state, events } = step(d, { type: 'skipDraft' });
  assert.deepEqual(find(events, 'boardStart'), { type: 'boardStart', boardIndex: 1, target: Math.round(435 * 0.85), moves: 11 });
  assert.equal(state.moves, 11);
  assert.equal(state.target, 370);
  // Gentle soil stacks with Meadow.
  const g = newRun({ seed: 'gm', gentle: true, unlockedCharmIds: ALL });
  const { state: gd } = step({ ...g, grid: uniformGrid(0), charms: ['meadow'] }, { type: 'tap', index: 0 });
  assert.equal(step(gd, { type: 'skipDraft' }).state.target, Math.round(435 * 0.9 * 0.85));
});

test('Compost: tapping a lone tile turns it Wild and costs a move; can lose that way', () => {
  const g = noGroupsGrid();
  const s = scenario({ grid: g, charms: ['compost'] });
  const { state, events } = step(s, { type: 'tap', index: 7 });
  assert.deepEqual(events, [{ type: 'wild', index: 7 }]);
  assert.equal(state.grid.cells[7], WILD);
  assert.equal(state.moves, 9);
  assert.equal(state.score, 0);
  assert.equal(state.boardMoveIndex, 0, 'not a clear');
  // The new wild now pairs with any neighbour: tapping it clears wild + the
  // lowest-kind neighbour (kind 0 at index 8) rather than composting again.
  const again = step(state, { type: 'tap', index: 7 });
  const clear = find(again.events, 'clear');
  assert.deepEqual(clear.indices, [7, 8]);
  assert.equal(clear.kind, 0);
  assert.equal(again.state.moves, 8);
  // A truly isolated wild (empty neighbours) is invalid: no re-compost.
  const iso = gridFrom(['W.....', '......', '......', '......', '......', '......', '......']);
  const r = step({ ...s, grid: iso }, { type: 'tap', index: 0 });
  assert.deepEqual(r.events, [{ type: 'invalid', index: 0 }]);
  // Composting the last move below target ends the season.
  const last = step({ ...s, moves: 1 }, { type: 'tap', index: 7 });
  assert.deepEqual(types(last.events), ['wild', 'runEnded']);
  assert.equal(last.state.phase, 'ended');
});

test('Deep Roots: a 6+ clear refunds the move', () => {
  const g = gridFrom([
    '000000',
    '123412',
    '234123',
    '341234',
    '412341',
    '123412',
    '234123',
  ]);
  const { state } = step(scenario({ grid: g, charms: ['roots'], target: 99999 }), { type: 'tap', index: 0 });
  assert.equal(state.moves, 10);
  assert.equal(state.stats.clears, 1);
});

test('Echo ×3 on the first clear only; Ladybird and Twin see pre-clear counters', () => {
  const s = scenario({ grid: pairGrid(), charms: ['echo', 'ladybird'], target: 99999 });
  const first = step(s, { type: 'tap', index: idx(6, 0) });
  // 40 × 3 (echo) × 1.5 (ladybird: first clear is the biggest so far) = 180
  assert.equal(find(first.events, 'clear').points, 180);
  assert.deepEqual(find(first.events, 'clear').breakdown.map((b) => b.charmId).sort(), ['echo', 'ladybird']);
  // Second clear of a pair elsewhere: no echo; ladybird does NOT apply (2 only ties the record); twin applies (lastK 2).
  const g2 = pairGrid();
  const s2 = { ...first.state, grid: g2, charms: ['echo', 'ladybird', 'twin'] };
  const second = step(s2, { type: 'tap', index: idx(6, 0) });
  assert.equal(find(second.events, 'clear').points, 40 * 2);
  assert.deepEqual(find(second.events, 'clear').breakdown.map((b) => b.charmId).sort(), ['twin']);
  // A bigger group beats the record and earns +50% again.
  const g3 = pairGrid();
  g3.cells[idx(6, 2)] = 0; // make it a triple
  const third = step({ ...second.state, grid: g3, charms: ['ladybird'] }, { type: 'tap', index: idx(6, 0) });
  assert.equal(find(third.events, 'clear').points, 90 * 1.5);
});

// ── dead boards are reshuffled ───────────────────────────────────────────

/** Greedy play: always tap the biggest group; returns how many taps happened. */
function playZen(seed, taps) {
  let s = newRun({ seed, mode: 'zen' });
  let reshuffles = 0;
  for (let i = 0; i < taps; i++) {
    const h = hintIndex(s);
    assert.notEqual(h, null, `seed ${seed}: no legal move after ${i} taps`);
    const r = step(s, { type: 'tap', index: h });
    s = r.state;
    reshuffles += r.events.filter((e) => e.type === 'reshuffle').length;
    assert.ok(bestGroup(s.grid), `seed ${seed}: dead board left after tap ${i}`);
    assert.equal(s.phase, 'play');
  }
  return reshuffles;
}

test('zen: a board that runs out of groups is reshuffled so a legal move always exists', () => {
  // seed zen-40 used to be dead after 10 greedy taps.
  const total = ['zen-40', 'zen-1', 'zen-7', 'zen-13'].reduce((n, seed) => n + playZen(seed, 400), 0);
  assert.ok(total > 0, 'at least one reshuffle happened across 1600 greedy zen taps');
});

test('reshuffle is deterministic, keeps the multiset of tiles, and emits a reshuffle event', () => {
  const s = scenario({ grid: noGroupsGrid(), mode: 'zen' }, { mode: 'zen' });
  // Make the only pair, tap it, and the remaining 40 singletons + 2 spawns may be dead → reshuffled.
  const dead = { ...s, grid: noGroupsGrid() };
  assert.equal(hasMove(dead), false);
  const a = step(dead, { type: 'reshuffle' });
  const b = step(dead, { type: 'reshuffle' });
  assert.deepEqual(a.state.grid.cells, b.state.grid.cells, 'same rng state → same shuffle');
  assert.equal(a.events[0].type, 'reshuffle');
  assert.deepEqual(a.events[0].cells, a.state.grid.cells);
  assert.deepEqual(a.events[0].from, noGroupsGrid().cells, 'the event carries the dead cells it replaced');
  assert.ok(bestGroup(a.state.grid), 'a group exists afterwards');
  assert.deepEqual(a.state.grid.cells.slice().sort(), noGroupsGrid().cells.slice().sort(), 'same tiles, rearranged');
  assert.ok(hasMove(a.state));
  // On a live board the action is invalid (cannot fish for a better grid).
  const live = step(a.state, { type: 'reshuffle' });
  assert.equal(live.state, a.state);
  assert.equal(live.events[0].type, 'invalid');
});

test('season: a dead board after a clear is reshuffled instead of stranding the run', () => {
  // A groupless grid with one pair in the top row: after the clear only the two
  // spawned tiles can form a group, so the board is dead for most rng states.
  const g = noGroupsGrid();
  g.cells[idx(0, 0)] = 1;
  g.cells[idx(0, 1)] = 1;
  g.cells[idx(1, 0)] = 0; // was 1; 0 touches only 1 (above), 2 (below), 3 (right)
  assert.deepEqual(bestGroup(g), [idx(0, 0), idx(0, 1)], 'exactly one pair');
  let found = 0;
  for (let n = 0; n < 60; n++) {
    const s = { ...newRun({ seed: `dead-${n}` }), grid: g, moves: 4 };
    const r = step(s, { type: 'tap', index: idx(0, 0) });
    assert.equal(r.state.phase, 'play');
    assert.ok(bestGroup(r.state.grid), `seed dead-${n}: left with no group`);
    assert.ok(hasMove(r.state));
    if (r.events.some((e) => e.type === 'reshuffle')) {
      found += 1;
      assert.deepEqual(types(r.events), ['clear', 'fall', 'reshuffle']);
      assert.equal(r.state.moves, 3, 'the reshuffle itself costs nothing');
    }
  }
  assert.ok(found > 0, 'at least one season reshuffle observed');
});

test('Compost counts as a legal move: a groupless board is not reshuffled while Compost is held', () => {
  const s = scenario({ grid: noGroupsGrid(), charms: ['compost'], moves: 3 });
  assert.equal(hasMove(s), true);
  const r = step(s, { type: 'reshuffle' });
  assert.equal(r.events[0].type, 'invalid');
  // ...but with no moves left Compost cannot be used, so it does not count.
  assert.equal(hasMove({ ...s, moves: 0 }), false);
});

test('boardStart never hands out a dead grid (seeds swept)', () => {
  for (let n = 0; n < 500; n++) {
    const s = newRun({ seed: `start-${n}` });
    assert.ok(bestGroup(s.grid), `seed start-${n}`);
  }
});

test('Trellis and Sunlight stack multiplicatively; Hive adds first', () => {
  // Whole grid of poppies: k=42, full column, kind 0.
  const { events } = step(scenario({ grid: uniformGrid(0), charms: ['hive', 'trellis', 'sun'] }), { type: 'tap', index: 0 });
  const clear = find(events, 'clear');
  assert.equal(clear.points, (42 * 42 * 10 + 42 * 15) * 2 * 2);
});

test('Pollen: every 3rd clear emits a wild event and plants a wild', () => {
  let s = scenario({ charms: ['pollen'], target: 1e9 });
  const wildEvents = [];
  for (let i = 0; i < 3; i++) {
    const r = step(s, { type: 'tap', index: hintIndex(s) });
    s = r.state;
    wildEvents.push(r.events.filter((e) => e.type === 'wild'));
  }
  assert.equal(wildEvents[0].length, 0);
  assert.equal(wildEvents[1].length, 0);
  assert.equal(wildEvents[2].length, 1);
  assert.equal(s.grid.cells[wildEvents[2][0].index], WILD);
  assert.equal(s.pollenCounter, 3);
});

test('Bumblebee: a bloom plants a wild among the spawned tiles', () => {
  const { state, events } = step(scenario({ grid: uniformGrid(1), charms: ['bee'], target: 1e9 }), { type: 'tap', index: 0 });
  const wild = find(events, 'wild');
  assert.ok(wild, 'wild event present');
  assert.ok(find(events, 'fall').spawned.includes(wild.index));
  assert.equal(state.grid.cells[wild.index], WILD);
  assert.equal(state.grid.cells.filter((v) => v === WILD).length, 1);
  // Order: clear, fall, wild.
  assert.deepEqual(types(events), ['clear', 'fall', 'wild']);
  // No bloom → no wild.
  const small = step(scenario({ grid: pairGrid(), charms: ['bee'] }), { type: 'tap', index: idx(6, 0) });
  assert.equal(find(small.events, 'wild'), undefined);
});

test('Gust: one random tile changes to a different colour after each clear', () => {
  const { state, events } = step(scenario({ grid: pairGrid(), charms: ['gust'] }), { type: 'tap', index: idx(6, 0) });
  const sh = find(events, 'shuffle');
  assert.ok(sh);
  assert.ok(sh.kind >= 0 && sh.kind < 5);
  assert.equal(state.grid.cells[sh.index], sh.kind);
  assert.equal(state.moves, 9, 'free');
});

test('Rainbow in a run: a wild inside a poppy group lets every colour charm apply', () => {
  const g = noGroupsGrid();
  g.cells[idx(6, 0)] = 0;
  g.cells[idx(6, 1)] = WILD;
  for (const i of [idx(5, 0), idx(5, 1), idx(6, 2)]) if (g.cells[i] === 0) g.cells[i] = 3;
  // Make sure (5,1) and (6,2) don't give the wild a bigger group than the single 0: they are singletons anyway.
  const s = scenario({ grid: g, charms: ['sun', 'rain', 'rainbow'], target: 1e9 });
  const { events } = step(s, { type: 'tap', index: idx(6, 0) });
  const clear = find(events, 'clear');
  assert.equal(clear.k, 2);
  assert.equal(clear.kind, 0);
  assert.equal(clear.points, 40 * 2 * 2);
});

test('Harvest Moon counts the held charms including itself', () => {
  const { events } = step(scenario({ grid: pairGrid(), charms: ['moon', 'lantern', 'thrift'], target: 1e9 }), { type: 'tap', index: idx(6, 0) });
  assert.equal(find(events, 'clear').points, 40 * 1.75);
});

test('Frost ×4 on a pair', () => {
  const { events } = step(scenario({ grid: pairGrid(), charms: ['frost'], target: 1e9 }), { type: 'tap', index: idx(6, 0) });
  assert.equal(find(events, 'clear').points, 160);
});
