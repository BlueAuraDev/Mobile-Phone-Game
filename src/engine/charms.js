/**
 * charms.js — the 24 charms, their hooks, scoring and the draft.
 *
 * Every hook is pure: it receives plain data and returns plain data.
 *
 * Hook shapes (all optional):
 *   scoreMods(ctx)        ctx = { k, kind, kindsInGroup:Set, isFullColumn, boardMoveIndex,
 *                                 lastK, maxKThisBoard, charmCount, wildIsAllKinds }
 *                         → { mult?, add? }
 *   onClear(ctx, state)   → { movesDelta?, plantWild?, shuffleOne?, spawnWildInCleared? }
 *   boardStart(state)     → { movesDelta?, targetMult? }
 *   boardWin(state)       → { carryScore?, seedsPerMove? }
 *   allowSingleton        boolean (Compost)
 *   hint                  boolean (Lantern)
 *   wildIsAllKinds        boolean (Rainbow)
 *   seedsPer50            number  (Seed Bank)
 *
 * Conventions used by run.js when building ctx / state for hooks:
 *   - ctx.kind is the group's non-wild kind, or WILD for an all-wild group.
 *   - ctx.boardMoveIndex, ctx.lastK, ctx.maxKThisBoard are the values BEFORE
 *     this clear is recorded (so Echo sees 0 on the first clear, Ladybird sees
 *     the previous best, Twin sees the previous k).
 *   - onClear receives the state AFTER counters for this clear were bumped
 *     (state.pollenCounter already includes this clear).
 *   - ctx.wildIsAllKinds is injected by applyScore when Rainbow is held.
 */

import { WILD } from './grid.js';

export const RARITY_WEIGHTS = { common: 60, uncommon: 30, rare: 10 };

/** Build a "kind K scores ×2" colour charm. With Rainbow held, wilds count too. */
function colourCharm(id, name, glyph, blurb, kind) {
  return {
    id,
    name,
    glyph,
    blurb,
    rarity: 'common',
    unlockSeeds: 0,
    hooks: {
      scoreMods(ctx) {
        const matches =
          ctx.kind === kind ||
          (ctx.wildIsAllKinds && ctx.kindsInGroup && ctx.kindsInGroup.has(WILD));
        return matches ? { mult: 2 } : {};
      },
    },
  };
}

export const CHARMS = [
  // ── Starters (unlockSeeds 0) ───────────────────────────────────────────
  colourCharm('sun', 'Sunlight', '☀', 'Poppies score ×2', 0),
  colourCharm('rain', 'Rainfall', '☂', 'Bluebells score ×2', 1),
  colourCharm('honey', 'Honey', '🍯', 'Buttercups score ×2', 2),
  colourCharm('dusk', 'Dusk', '🌙', 'Lavender scores ×2', 3),
  colourCharm('luck', 'Four-leaf', '🍀', 'Clover scores ×2', 4),
  {
    id: 'hive',
    name: 'Hive',
    glyph: '🐝',
    blurb: '+15 points per tile cleared',
    rarity: 'common',
    unlockSeeds: 0,
    hooks: {
      scoreMods(ctx) {
        return { add: ctx.k * 15 };
      },
    },
  },
  {
    id: 'roots',
    name: 'Deep Roots',
    glyph: '🌱',
    blurb: 'Groups of 6+ refund the move',
    rarity: 'uncommon',
    unlockSeeds: 0,
    hooks: {
      onClear(ctx) {
        return ctx.k >= 6 ? { movesDelta: 1 } : {};
      },
    },
  },
  {
    id: 'echo',
    name: 'Echo',
    glyph: '〰',
    blurb: 'First clear of each board scores ×3',
    rarity: 'uncommon',
    unlockSeeds: 0,
    hooks: {
      scoreMods(ctx) {
        return ctx.boardMoveIndex === 0 ? { mult: 3 } : {};
      },
    },
  },
  {
    id: 'thrift',
    name: 'Thrift',
    glyph: '🪙',
    blurb: 'Leftover moves give double seeds',
    rarity: 'common',
    unlockSeeds: 0,
    hooks: {
      boardWin() {
        return { seedsPerMove: 10 };
      },
    },
  },
  {
    id: 'compost',
    name: 'Compost',
    glyph: '🪱',
    blurb: 'Tap a lone tile to turn it Wild (costs a move)',
    rarity: 'uncommon',
    unlockSeeds: 0,
    hooks: { allowSingleton: true },
  },
  {
    id: 'ladybird',
    name: 'Ladybird',
    glyph: '🐞',
    blurb: 'Beating your biggest group this board scores +50%',
    rarity: 'common',
    unlockSeeds: 0,
    hooks: {
      // Only a NEW record for this board scores the bonus (strictly bigger
      // than every earlier clear). The first clear is always a record.
      scoreMods(ctx) {
        return ctx.k > (ctx.maxKThisBoard || 0) ? { mult: 1.5 } : {};
      },
    },
  },
  {
    id: 'trellis',
    name: 'Trellis',
    glyph: '🪜',
    blurb: 'Clearing a whole column scores ×2',
    rarity: 'uncommon',
    unlockSeeds: 0,
    hooks: {
      scoreMods(ctx) {
        return ctx.isFullColumn ? { mult: 2 } : {};
      },
    },
  },

  // ── 300 seeds ──────────────────────────────────────────────────────────
  {
    id: 'pollen',
    name: 'Pollen',
    glyph: '✨',
    blurb: 'Every 3rd clear plants a Wild somewhere',
    rarity: 'uncommon',
    unlockSeeds: 300,
    hooks: {
      onClear(ctx, state) {
        const n = (state && state.pollenCounter) || 0;
        return n > 0 && n % 3 === 0 ? { plantWild: true } : {};
      },
    },
  },
  {
    id: 'moon',
    name: 'Harvest Moon',
    glyph: '🌕',
    blurb: '+25% score per charm you hold',
    rarity: 'rare',
    unlockSeeds: 300,
    hooks: {
      scoreMods(ctx) {
        return { mult: 1 + 0.25 * (ctx.charmCount || 0) };
      },
    },
  },

  // ── 700 seeds ──────────────────────────────────────────────────────────
  {
    id: 'bee',
    name: 'Bumblebee',
    glyph: '🐝',
    blurb: 'Blooms (6+) spawn a Wild in the cleared area',
    rarity: 'uncommon',
    unlockSeeds: 700,
    hooks: {
      onClear(ctx) {
        return ctx.k >= 6 ? { spawnWildInCleared: true } : {};
      },
    },
  },
  {
    id: 'frost',
    name: 'Frost',
    glyph: '❄',
    blurb: 'Groups of exactly 2 score ×4',
    rarity: 'common',
    unlockSeeds: 700,
    hooks: {
      scoreMods(ctx) {
        return ctx.k === 2 ? { mult: 4 } : {};
      },
    },
  },

  // ── 1200 seeds ─────────────────────────────────────────────────────────
  {
    id: 'sprinkler',
    name: 'Sprinkler',
    glyph: '💦',
    blurb: '+1 move at the start of every board',
    rarity: 'common',
    unlockSeeds: 1200,
    hooks: {
      boardStart() {
        return { movesDelta: 1 };
      },
    },
  },
  {
    id: 'mulch',
    name: 'Mulch',
    glyph: '🍂',
    blurb: '10% of leftover board score carries to the next board',
    rarity: 'uncommon',
    unlockSeeds: 1200,
    hooks: {
      boardWin(state) {
        const leftover = Math.max(0, (state.score || 0) - (state.target || 0));
        return { carryScore: Math.floor(leftover * 0.1) };
      },
    },
  },

  // ── 1800 seeds ─────────────────────────────────────────────────────────
  {
    id: 'rainbow',
    name: 'Rainbow',
    glyph: '🌈',
    blurb: 'Wilds score as every colour',
    rarity: 'rare',
    unlockSeeds: 1800,
    hooks: { wildIsAllKinds: true },
  },
  {
    id: 'gust',
    name: 'Gust',
    glyph: '🍃',
    blurb: 'After a clear, one random tile changes colour',
    rarity: 'common',
    unlockSeeds: 1800,
    hooks: {
      onClear() {
        return { shuffleOne: true };
      },
    },
  },

  // ── 2500 seeds ─────────────────────────────────────────────────────────
  {
    id: 'lantern',
    name: 'Lantern',
    glyph: '🏮',
    blurb: 'Shows your best available group',
    rarity: 'common',
    unlockSeeds: 2500,
    hooks: { hint: true },
  },
  {
    id: 'seedbank',
    name: 'Seed Bank',
    glyph: '🏦',
    blurb: '+1 seed per 50 points scored',
    rarity: 'uncommon',
    unlockSeeds: 2500,
    hooks: { seedsPer50: 1 },
  },

  // ── 3500 seeds ─────────────────────────────────────────────────────────
  {
    id: 'twin',
    name: 'Twin Bloom',
    glyph: '👯',
    blurb: 'Two same-size groups in a row score ×2',
    rarity: 'rare',
    unlockSeeds: 3500,
    hooks: {
      scoreMods(ctx) {
        return ctx.lastK > 0 && ctx.lastK === ctx.k ? { mult: 2 } : {};
      },
    },
  },
  {
    id: 'meadow',
    name: 'Meadow',
    glyph: '🌼',
    blurb: 'Board targets −15%',
    rarity: 'rare',
    unlockSeeds: 3500,
    hooks: {
      boardStart() {
        return { targetMult: 0.85 };
      },
    },
  },
];

const BY_ID = new Map(CHARMS.map((c) => [c.id, c]));

/** @returns {object|undefined} the charm definition for an id */
export function charmById(id) {
  return BY_ID.get(id);
}

/** Resolve a list of ids and/or charm objects into charm objects (unknown ids dropped). */
export function resolveCharms(list) {
  const out = [];
  for (const item of list || []) {
    const c = typeof item === 'string' ? charmById(item) : item;
    if (c && c.hooks) out.push(c);
  }
  return out;
}

/**
 * Pick `count` charms for a draft, weighted by rarity (60/30/10), never a charm
 * already held, only unlocked ones. Returns fewer if fewer are available.
 * Deterministic given the rng.
 * @param {*} rng
 * @param {string[]} heldIds
 * @param {string[]} unlockedIds
 * @param {number} count
 * @returns {string[]} charm ids
 */
export function draftOptions(rng, heldIds, unlockedIds, count = 3) {
  const held = new Set(heldIds || []);
  const unlocked = new Set(unlockedIds || []);
  // Pool in canonical CHARMS order so results depend only on the rng.
  let pool = CHARMS.filter((c) => unlocked.has(c.id) && !held.has(c.id));
  const picks = [];
  while (picks.length < count && pool.length > 0) {
    const total = pool.reduce((sum, c) => sum + (RARITY_WEIGHTS[c.rarity] || 0), 0);
    let roll = rng.next() * total;
    let chosen = pool[pool.length - 1];
    for (const c of pool) {
      roll -= RARITY_WEIGHTS[c.rarity] || 0;
      if (roll < 0) {
        chosen = c;
        break;
      }
    }
    picks.push(chosen.id);
    pool = pool.filter((c) => c !== chosen);
  }
  return picks;
}

/**
 * Score a clear. Order: base k*k*10, then every `add` summed, then every
 * `mult` multiplied: points = round((k*k*10 + Σadd) × Πmult).
 * @param {object} baseCtx see scoreMods ctx above (charmCount and wildIsAllKinds optional)
 * @param {Array<string|object>} heldCharms ids or charm objects
 * @returns {{ points:number, breakdown: {charmId:string,label:string,mult?:number,add?:number}[] }}
 */
export function applyScore(baseCtx, heldCharms) {
  const held = resolveCharms(heldCharms);
  const ctx = {
    ...baseCtx,
    charmCount: baseCtx.charmCount ?? held.length,
    wildIsAllKinds:
      baseCtx.wildIsAllKinds ?? held.some((c) => c.hooks.wildIsAllKinds === true),
  };
  const k = ctx.k || 0;
  const base = k * k * 10;
  const breakdown = [];
  let add = 0;
  let mult = 1;
  for (const c of held) {
    if (typeof c.hooks.scoreMods !== 'function') continue;
    const mods = c.hooks.scoreMods(ctx) || {};
    if (typeof mods.add === 'number' && mods.add !== 0) {
      add += mods.add;
      breakdown.push({ charmId: c.id, label: c.name, add: mods.add });
    }
    if (typeof mods.mult === 'number' && mods.mult !== 1) {
      mult *= mods.mult;
      breakdown.push({ charmId: c.id, label: c.name, mult: mods.mult });
    }
  }
  return { points: Math.round((base + add) * mult), breakdown };
}
