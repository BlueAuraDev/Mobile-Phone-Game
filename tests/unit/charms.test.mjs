import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../src/engine/rng.js';
import { WILD } from '../../src/engine/grid.js';
import {
  CHARMS, charmById, draftOptions, applyScore, resolveCharms, RARITY_WEIGHTS,
} from '../../src/engine/charms.js';
import { UNLOCKS } from '../../src/engine/unlocks.js';

/** A plain scoring context with sensible defaults, overridable. */
function ctx(over = {}) {
  return {
    k: 3,
    kind: 0,
    kindsInGroup: new Set([0]),
    isFullColumn: false,
    boardMoveIndex: 2,
    lastK: 0,
    maxKThisBoard: 5,
    charmCount: 1,
    ...over,
  };
}

const hooksOf = (id) => charmById(id).hooks;

// ── Table integrity ─────────────────────────────────────────────────────

test('CHARMS has 24 unique, well-formed entries', () => {
  assert.equal(CHARMS.length, 24);
  const ids = new Set();
  for (const c of CHARMS) {
    assert.ok(typeof c.id === 'string' && c.id, 'id');
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`);
    ids.add(c.id);
    assert.ok(typeof c.name === 'string' && c.name);
    assert.ok(typeof c.glyph === 'string' && c.glyph);
    assert.ok(typeof c.blurb === 'string' && c.blurb.length > 0 && c.blurb.length <= 60, `blurb ${c.id}`);
    assert.ok(['common', 'uncommon', 'rare'].includes(c.rarity), `rarity ${c.id}`);
    assert.ok(Number.isInteger(c.unlockSeeds) && c.unlockSeeds >= 0);
    assert.ok(c.hooks && typeof c.hooks === 'object');
  }
});

test('charm ids and unlockSeeds agree with DESIGN.md / unlocks table', () => {
  const expected = [
    'sun', 'rain', 'honey', 'dusk', 'luck', 'hive', 'roots', 'echo', 'thrift', 'compost', 'ladybird', 'trellis',
    'pollen', 'moon', 'bee', 'frost', 'sprinkler', 'mulch', 'rainbow', 'gust', 'lantern', 'seedbank', 'twin', 'meadow',
  ];
  assert.deepEqual(CHARMS.map((c) => c.id), expected);
  const starters = CHARMS.filter((c) => c.unlockSeeds === 0).map((c) => c.id);
  assert.equal(starters.length, 12);
  for (const tier of UNLOCKS) {
    for (const id of tier.charms) assert.equal(charmById(id).unlockSeeds, tier.seeds, id);
  }
});

test('charmById and resolveCharms', () => {
  assert.equal(charmById('sun').name, 'Sunlight');
  assert.equal(charmById('nope'), undefined);
  const r = resolveCharms(['sun', 'nope', charmById('hive')]);
  assert.deepEqual(r.map((c) => c.id), ['sun', 'hive']);
  assert.deepEqual(resolveCharms(undefined), []);
});

// ── applyScore ordering ────────────────────────────────────────────────

test('applyScore: base k*k*10 with no charms', () => {
  const r = applyScore(ctx({ k: 4 }), []);
  assert.equal(r.points, 160);
  assert.deepEqual(r.breakdown, []);
});

test('applyScore: adds are summed before mults are multiplied', () => {
  // k=2: base 40, hive +30 → 70, frost ×4 and sun ×2 → 560.
  const r = applyScore(ctx({ k: 2, kind: 0 }), ['frost', 'hive', 'sun']);
  assert.equal(r.points, (40 + 30) * 4 * 2);
  const kinds = r.breakdown.map((b) => b.charmId).sort();
  assert.deepEqual(kinds, ['frost', 'hive', 'sun']);
  for (const b of r.breakdown) {
    assert.ok(typeof b.label === 'string');
    assert.ok('mult' in b || 'add' in b);
  }
});

test('applyScore: rounds, accepts charm objects, and reports charmCount automatically', () => {
  // moon with 3 charms held → ×1.75; k=1 base 10 → 17.5 → 18
  const r = applyScore({ k: 1, kind: 0, kindsInGroup: new Set([0]) }, [charmById('moon'), 'lantern', 'thrift']);
  assert.equal(r.points, 18);
  assert.deepEqual(r.breakdown, [{ charmId: 'moon', label: 'Harvest Moon', mult: 1.75 }]);
});

// ── One test per charm hook ───────────────────────────────────────────

test('sun: Poppies (kind 0) ×2', () => {
  assert.deepEqual(hooksOf('sun').scoreMods(ctx({ kind: 0 })), { mult: 2 });
  assert.deepEqual(hooksOf('sun').scoreMods(ctx({ kind: 1 })), {});
});

test('rain: Bluebells (kind 1) ×2', () => {
  assert.deepEqual(hooksOf('rain').scoreMods(ctx({ kind: 1 })), { mult: 2 });
  assert.deepEqual(hooksOf('rain').scoreMods(ctx({ kind: 0 })), {});
});

test('honey: Buttercups (kind 2) ×2', () => {
  assert.deepEqual(hooksOf('honey').scoreMods(ctx({ kind: 2 })), { mult: 2 });
  assert.deepEqual(hooksOf('honey').scoreMods(ctx({ kind: 3 })), {});
});

test('dusk: Lavender (kind 3) ×2', () => {
  assert.deepEqual(hooksOf('dusk').scoreMods(ctx({ kind: 3 })), { mult: 2 });
  assert.deepEqual(hooksOf('dusk').scoreMods(ctx({ kind: 4 })), {});
});

test('luck: Clover (kind 4) ×2', () => {
  assert.deepEqual(hooksOf('luck').scoreMods(ctx({ kind: 4 })), { mult: 2 });
  assert.deepEqual(hooksOf('luck').scoreMods(ctx({ kind: 0 })), {});
});

test('hive: +15 per tile', () => {
  assert.deepEqual(hooksOf('hive').scoreMods(ctx({ k: 7 })), { add: 105 });
  assert.equal(applyScore(ctx({ k: 2, kind: 9 }), ['hive']).points, 40 + 30);
});

test('roots: groups of 6+ refund the move', () => {
  assert.deepEqual(hooksOf('roots').onClear(ctx({ k: 6 }), {}), { movesDelta: 1 });
  assert.deepEqual(hooksOf('roots').onClear(ctx({ k: 5 }), {}), {});
});

test('echo: first clear of a board ×3', () => {
  assert.deepEqual(hooksOf('echo').scoreMods(ctx({ boardMoveIndex: 0 })), { mult: 3 });
  assert.deepEqual(hooksOf('echo').scoreMods(ctx({ boardMoveIndex: 1 })), {});
});

test('thrift: seedsPerMove 10 on board win', () => {
  assert.deepEqual(hooksOf('thrift').boardWin({ score: 500, target: 300, moves: 4 }), { seedsPerMove: 10 });
});

test('compost: allowSingleton flag', () => {
  assert.equal(hooksOf('compost').allowSingleton, true);
  assert.ok(!CHARMS.some((c) => c.id !== 'compost' && c.hooks.allowSingleton));
});

test('ladybird: only a NEW biggest group of the board scores +50% (ties do not)', () => {
  assert.deepEqual(hooksOf('ladybird').scoreMods(ctx({ k: 5, maxKThisBoard: 4 })), { mult: 1.5 });
  assert.deepEqual(hooksOf('ladybird').scoreMods(ctx({ k: 5, maxKThisBoard: 5 })), {}, 'a tie is not a new record');
  assert.deepEqual(hooksOf('ladybird').scoreMods(ctx({ k: 3, maxKThisBoard: 5 })), {});
  assert.deepEqual(hooksOf('ladybird').scoreMods(ctx({ k: 2, maxKThisBoard: 0 })), { mult: 1.5 }, 'first clear qualifies');
  assert.deepEqual(hooksOf('ladybird').scoreMods(ctx({ k: 2, maxKThisBoard: 2 })), {}, 'second pair in a row does not');
});

test('trellis: full column ×2', () => {
  assert.deepEqual(hooksOf('trellis').scoreMods(ctx({ isFullColumn: true })), { mult: 2 });
  assert.deepEqual(hooksOf('trellis').scoreMods(ctx({ isFullColumn: false })), {});
});

test('pollen: every 3rd clear plants a wild', () => {
  const h = hooksOf('pollen');
  assert.deepEqual(h.onClear(ctx(), { pollenCounter: 1 }), {});
  assert.deepEqual(h.onClear(ctx(), { pollenCounter: 2 }), {});
  assert.deepEqual(h.onClear(ctx(), { pollenCounter: 3 }), { plantWild: true });
  assert.deepEqual(h.onClear(ctx(), { pollenCounter: 6 }), { plantWild: true });
  assert.deepEqual(h.onClear(ctx(), { pollenCounter: 0 }), {});
});

test('moon: +25% per charm held', () => {
  assert.deepEqual(hooksOf('moon').scoreMods(ctx({ charmCount: 4 })), { mult: 2 });
  assert.deepEqual(hooksOf('moon').scoreMods(ctx({ charmCount: 1 })), { mult: 1.25 });
});

test('bee: blooms spawn a wild in the cleared area', () => {
  assert.deepEqual(hooksOf('bee').onClear(ctx({ k: 6 }), {}), { spawnWildInCleared: true });
  assert.deepEqual(hooksOf('bee').onClear(ctx({ k: 5 }), {}), {});
});

test('frost: exactly 2 ×4', () => {
  assert.deepEqual(hooksOf('frost').scoreMods(ctx({ k: 2 })), { mult: 4 });
  assert.deepEqual(hooksOf('frost').scoreMods(ctx({ k: 3 })), {});
});

test('sprinkler: +1 move at board start', () => {
  assert.deepEqual(hooksOf('sprinkler').boardStart({}), { movesDelta: 1 });
});

test('mulch: carries 10% of leftover board score (floored, never negative)', () => {
  assert.deepEqual(hooksOf('mulch').boardWin({ score: 1000, target: 300 }), { carryScore: 70 });
  assert.deepEqual(hooksOf('mulch').boardWin({ score: 309, target: 300 }), { carryScore: 0 });
  assert.deepEqual(hooksOf('mulch').boardWin({ score: 100, target: 300 }), { carryScore: 0 });
});

test('rainbow: wilds count as every colour for the colour charms', () => {
  assert.equal(hooksOf('rainbow').wildIsAllKinds, true);
  // An all-wild group (kind WILD) with every colour charm + rainbow: ×2^5.
  const wildCtx = ctx({ k: 2, kind: WILD, kindsInGroup: new Set([WILD]) });
  const withRainbow = applyScore(wildCtx, ['sun', 'rain', 'honey', 'dusk', 'luck', 'rainbow']);
  assert.equal(withRainbow.points, 40 * 32);
  const without = applyScore(wildCtx, ['sun', 'rain', 'honey', 'dusk', 'luck']);
  assert.equal(without.points, 40);
  // A poppy group containing a wild: with rainbow, rain also applies.
  const mixed = ctx({ k: 3, kind: 0, kindsInGroup: new Set([0, WILD]) });
  assert.equal(applyScore(mixed, ['sun', 'rain', 'rainbow']).points, 90 * 4);
  assert.equal(applyScore(mixed, ['sun', 'rain']).points, 90 * 2);
});

test('gust: shuffles one tile after every clear', () => {
  assert.deepEqual(hooksOf('gust').onClear(ctx(), {}), { shuffleOne: true });
});

test('lantern: hint flag', () => {
  assert.equal(hooksOf('lantern').hint, true);
  assert.ok(!CHARMS.some((c) => c.id !== 'lantern' && c.hooks.hint));
});

test('seedbank: +1 seed per 50 points', () => {
  assert.equal(hooksOf('seedbank').seedsPer50, 1);
});

test('twin: same size as the previous clear ×2', () => {
  assert.deepEqual(hooksOf('twin').scoreMods(ctx({ k: 3, lastK: 3 })), { mult: 2 });
  assert.deepEqual(hooksOf('twin').scoreMods(ctx({ k: 3, lastK: 4 })), {});
  assert.deepEqual(hooksOf('twin').scoreMods(ctx({ k: 3, lastK: 0 })), {}, 'no previous clear');
});

test('meadow: target ×0.85 at board start', () => {
  assert.deepEqual(hooksOf('meadow').boardStart({}), { targetMult: 0.85 });
});

// ── draftOptions ──────────────────────────────────────────────────────

const ALL_IDS = CHARMS.map((c) => c.id);
const STARTERS = CHARMS.filter((c) => c.unlockSeeds === 0).map((c) => c.id);

test('draftOptions: 3 distinct ids, never held, only unlocked, deterministic', () => {
  const held = ['sun', 'hive'];
  const a = draftOptions(makeRng('d'), held, STARTERS);
  const b = draftOptions(makeRng('d'), held, STARTERS);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.equal(new Set(a).size, 3);
  for (const id of a) {
    assert.ok(STARTERS.includes(id));
    assert.ok(!held.includes(id));
  }
  // Many draws never produce a held or locked charm.
  const rng = makeRng('many');
  for (let i = 0; i < 500; i++) {
    for (const id of draftOptions(rng, held, STARTERS)) {
      assert.ok(STARTERS.includes(id) && !held.includes(id));
    }
  }
});

test('draftOptions: returns fewer when fewer are available, and [] when none', () => {
  assert.deepEqual(draftOptions(makeRng('x'), [], ['sun', 'rain']).sort(), ['rain', 'sun']);
  assert.deepEqual(draftOptions(makeRng('x'), ['sun'], ['sun']), []);
  assert.deepEqual(draftOptions(makeRng('x'), [], []), []);
  assert.equal(draftOptions(makeRng('x'), [], ALL_IDS, 5).length, 5);
});

test('draftOptions: rarity weighting 60/30/10 shows in frequencies', () => {
  assert.deepEqual(RARITY_WEIGHTS, { common: 60, uncommon: 30, rare: 10 });
  // Pool of exactly one of each rarity: frost (common), bee (uncommon), moon (rare).
  const pool = ['frost', 'bee', 'moon'];
  const rng = makeRng('weights');
  const first = { frost: 0, bee: 0, moon: 0 };
  const N = 6000;
  for (let i = 0; i < N; i++) first[draftOptions(rng, [], pool, 1)[0]]++;
  assert.ok(first.frost / N > 0.55 && first.frost / N < 0.65, `common ${first.frost}`);
  assert.ok(first.bee / N > 0.25 && first.bee / N < 0.35, `uncommon ${first.bee}`);
  assert.ok(first.moon / N > 0.07 && first.moon / N < 0.13, `rare ${first.moon}`);
});
