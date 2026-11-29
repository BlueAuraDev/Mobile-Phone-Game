/**
 * unlocks.js — lifetime-seed thresholds that open charms and palettes.
 * Seeds are never spent; `lifetimeSeeds` only ever grows.
 */

/** Unlock tiers in ascending order of seeds (per DESIGN.md). */
export const UNLOCKS = [
  {
    seeds: 0,
    charms: [
      'sun', 'rain', 'honey', 'dusk', 'luck', 'hive',
      'roots', 'echo', 'thrift', 'compost', 'ladybird', 'trellis',
    ],
    palettes: ['meadow'],
  },
  { seeds: 300, charms: ['pollen', 'moon'], palettes: [] },
  { seeds: 700, charms: ['bee', 'frost'], palettes: ['dusk'] },
  { seeds: 1200, charms: ['sprinkler', 'mulch'], palettes: [] },
  { seeds: 1800, charms: ['rainbow', 'gust'], palettes: ['tidepool'] },
  { seeds: 2500, charms: ['lantern', 'seedbank'], palettes: [] },
  { seeds: 3500, charms: ['twin', 'meadow'], palettes: ['night-garden'] },
];

/** Coerce odd inputs (undefined, NaN, negative) to a usable seed count. */
function clampSeeds(n) {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/**
 * Everything unlocked at a given lifetime seed count.
 * @param {number} lifetimeSeeds
 * @returns {{ charms: string[], palettes: string[] }}
 */
export function unlockedFor(lifetimeSeeds) {
  const seeds = clampSeeds(lifetimeSeeds);
  const charms = [];
  const palettes = [];
  for (const tier of UNLOCKS) {
    if (seeds >= tier.seeds) {
      charms.push(...tier.charms);
      palettes.push(...tier.palettes);
    }
  }
  return { charms, palettes };
}

/**
 * Items whose threshold lies in (before, after]. Announced on the end-of-run
 * card, in tier order then charms before palettes.
 * @param {number} before lifetime seeds before the run
 * @param {number} after lifetime seeds after the run
 * @returns {{ type: 'charm'|'palette', id: string }[]}
 */
export function newlyUnlocked(before, after) {
  const b = clampSeeds(before);
  const a = clampSeeds(after);
  const out = [];
  if (a <= b) return out;
  for (const tier of UNLOCKS) {
    if (tier.seeds > b && tier.seeds <= a) {
      for (const id of tier.charms) out.push({ type: 'charm', id });
      for (const id of tier.palettes) out.push({ type: 'palette', id });
    }
  }
  return out;
}
