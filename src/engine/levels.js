/**
 * levels.js — the 36-level garden campaign, plus daily and endless seeds.
 *
 * Each world is a sawtooth: easy open, rising build, one spike, a breather,
 * then a gate. A new blocker is introduced alone, practised, and only later
 * mixed with another. Star marks are leftover moves after a win.
 */

export const WORLDS = [
  { id: 1, name: 'Meadow', blurb: 'Learn the garden path.', from: 1, to: 9, palette: 'meadow' },
  { id: 2, name: 'Orchard', blurb: 'Frost and stones wake up.', from: 10, to: 18, palette: 'orchard' },
  { id: 3, name: 'Greenhouse', blurb: 'Two goals, fewer spare moves.', from: 19, to: 27, palette: 'glass' },
  { id: 4, name: 'Moonlit Garden', blurb: 'The long night bloom.', from: 28, to: 36, palette: 'night' },
];

/** Hand-set campaign. `seed` fixes the opening board. */
export const LEVELS = [
  // --- Meadow ---
  lv(1, 1, 'First Light', 'meadow-1', 18, 4, 8, 12, [{ type: 'score', target: 220 }], {
    intro: 'Tap a group of two or more matching flowers.',
    layout: [
      [0, 1, 2, 3, 0, 1],
      [1, 0, 0, 2, 3, 2],
      [2, 3, 1, 0, 1, 3],
      [0, 1, 2, 3, 2, 0],
      [3, 2, 0, 1, 0, 1],
      [1, 0, 3, 2, 1, 2],
      [2, 1, 0, 3, 2, 0],
    ],
  }),
  lv(2, 1, 'Open Beds', 'meadow-2', 16, 4, 6, 10, [{ type: 'score', target: 480 }]),
  lv(3, 1, 'Wide Blooms', 'meadow-3', 16, 4, 6, 10, [{ type: 'score', target: 640 }], {
    intro: 'Bigger groups score much more. A group of six is a Bloom.',
  }),
  lv(4, 1, 'Clover Count', 'meadow-4', 16, 5, 5, 9, [{ type: 'collect', kind: 4, count: 12 }], {
    intro: 'Collect the clover named in the goal.',
  }),
  lv(5, 1, 'Weed Patch', 'meadow-5', 16, 4, 5, 9, [{ type: 'weed', count: 4 }], {
    intro: 'Weeds leave when you clear flowers beside them.',
    weeds: [[3, 1], [3, 4], [5, 2], [5, 3]],
  }),
  lv(6, 1, 'Beside the Weeds', 'meadow-6', 22, 5, 6, 11, [
    { type: 'score', target: 520 },
    { type: 'weed', count: 3 },
  ], { weeds: [[2, 1], [4, 2], [4, 4]] }),
  lv(7, 1, 'Poppy Path', 'meadow-7', 18, 4, 5, 9, [{ type: 'collect', kind: 0, count: 12 }]),
  lv(8, 1, 'Tight Soil', 'meadow-8', 15, 5, 3, 7, [{ type: 'score', target: 900 }]),
  lv(9, 1, 'Meadow Gate', 'meadow-9', 20, 5, 4, 8, [
    { type: 'collect', kind: 2, count: 10 },
    { type: 'weed', count: 4 },
  ], { weeds: [[1, 2], [2, 4], [4, 1], [5, 3]] }),

  // --- Orchard ---
  lv(10, 2, 'Orchard Dawn', 'orchard-10', 16, 5, 6, 10, [{ type: 'score', target: 700 }]),
  lv(11, 2, 'Frost on the Buds', 'orchard-11', 16, 4, 5, 9, [{ type: 'frost', count: 6 }], {
    intro: 'Frost thaws when you clear that flower, or a flower beside it.',
    frost: [[1, 1], [1, 4], [3, 2], [3, 3], [5, 0], [5, 5]],
  }),
  lv(12, 2, 'Bluebell Harvest', 'orchard-12', 18, 4, 5, 9, [{ type: 'collect', kind: 1, count: 12 }]),
  lv(13, 2, 'Cold Weeds', 'orchard-13', 15, 5, 4, 8, [
    { type: 'weed', count: 4 },
    { type: 'frost', count: 4 },
  ], {
    weeds: [[2, 2], [2, 3], [5, 1], [5, 4]],
    frost: [[1, 0], [1, 5], [4, 2], [4, 3]],
  }),
  lv(14, 2, 'Stone Path', 'orchard-14', 16, 4, 5, 9, [{ type: 'stone', count: 3 }], {
    intro: 'Stones need two clears beside them. Flowers cannot fall through.',
    stones: [[3, 1], [3, 4], [5, 2]],
  }),
  lv(15, 2, 'Orchard Climb', 'orchard-15', 20, 5, 4, 8, [
    { type: 'score', target: 860 },
    { type: 'stone', count: 2 },
  ], { stones: [[2, 2], [4, 3]] }),
  lv(16, 2, 'Soft Rain', 'orchard-16', 18, 4, 6, 10, [{ type: 'collect', kind: 3, count: 12 }]),
  lv(17, 2, 'Hard Frost', 'orchard-17', 13, 5, 2, 5, [
    { type: 'frost', count: 8 },
    { type: 'score', target: 740 },
  ], { frost: [[0, 1], [0, 4], [2, 2], [2, 3], [4, 0], [4, 5], [6, 1], [6, 4]] }),
  lv(18, 2, 'Orchard Gate', 'orchard-18', 18, 5, 3, 7, [
    { type: 'weed', count: 4 },
    { type: 'stone', count: 3 },
  ], {
    weeds: [[1, 1], [1, 4], [6, 2], [6, 3]],
    stones: [[3, 0], [3, 5], [4, 2]],
  }),

  // --- Greenhouse ---
  lv(19, 3, 'Glass Light', 'glass-19', 16, 5, 6, 10, [{ type: 'score', target: 780 }]),
  lv(20, 3, 'Thick Frost', 'glass-20', 15, 5, 4, 8, [{ type: 'frost', count: 8 }], {
    frost: [[1, 0], [1, 2], [1, 5], [3, 1], [3, 4], [5, 0], [5, 3], [5, 5]],
  }),
  lv(21, 3, 'Stone Rows', 'glass-21', 20, 5, 4, 8, [{ type: 'stone', count: 3 }], {
    stones: [[2, 1], [2, 4], [4, 2]],
  }),
  lv(22, 3, 'Two Baskets', 'glass-22', 18, 4, 4, 8, [
    { type: 'collect', kind: 0, count: 10 },
    { type: 'collect', kind: 1, count: 10 },
  ]),
  lv(23, 3, 'Greenhouse Climb', 'glass-23', 20, 5, 4, 8, [
    { type: 'score', target: 1000 },
    { type: 'weed', count: 4 },
  ], { weeds: [[2, 1], [2, 4], [5, 2], [5, 3]] }),
  lv(24, 3, 'Open Pane', 'glass-24', 18, 5, 6, 10, [{ type: 'collect', kind: 4, count: 12 }]),
  lv(25, 3, 'Tangled Beds', 'glass-25', 14, 5, 3, 6, [
    { type: 'frost', count: 5 },
    { type: 'stone', count: 3 },
  ], {
    frost: [[1, 1], [1, 4], [3, 2], [4, 0], [4, 5]],
    stones: [[2, 2], [2, 3], [5, 1]],
  }),
  lv(26, 3, 'Short Season', 'glass-26', 12, 5, 2, 4, [{ type: 'score', target: 1200 }]),
  lv(27, 3, 'Greenhouse Gate', 'glass-27', 22, 5, 4, 8, [
    { type: 'collect', kind: 2, count: 10 },
    { type: 'weed', count: 3 },
    { type: 'stone', count: 2 },
  ], {
    weeds: [[1, 2], [3, 4], [6, 1]],
    stones: [[2, 1], [4, 4]],
  }),

  // --- Moonlit Garden ---
  lv(28, 4, 'Moonrise', 'night-28', 16, 5, 6, 9, [{ type: 'score', target: 900 }]),
  lv(29, 4, 'Night Weeds', 'night-29', 15, 5, 4, 7, [{ type: 'weed', count: 6 }], {
    weeds: [[1, 1], [1, 4], [3, 0], [3, 5], [5, 2], [5, 3]],
  }),
  lv(30, 4, 'Frozen Stones', 'night-30', 14, 5, 3, 6, [
    { type: 'frost', count: 6 },
    { type: 'stone', count: 3 },
  ], {
    frost: [[0, 2], [0, 3], [2, 1], [2, 4], [6, 0], [6, 5]],
    stones: [[3, 2], [3, 3], [5, 1]],
  }),
  lv(31, 4, 'Twin Harvest', 'night-31', 18, 4, 4, 8, [
    { type: 'collect', kind: 2, count: 10 },
    { type: 'collect', kind: 3, count: 10 },
  ]),
  lv(32, 4, 'Long Path', 'night-32', 13, 5, 2, 5, [
    { type: 'score', target: 1300 },
    { type: 'frost', count: 4 },
  ], { frost: [[1, 0], [1, 5], [4, 2], [4, 3]] }),
  lv(33, 4, 'Quiet Bed', 'night-33', 18, 4, 5, 9, [{ type: 'collect', kind: 0, count: 12 }]),
  lv(34, 4, 'Last Frost', 'night-34', 12, 5, 2, 4, [
    { type: 'score', target: 1100 },
    { type: 'weed', count: 4 },
    { type: 'stone', count: 2 },
  ], {
    weeds: [[2, 1], [2, 4], [5, 0], [5, 5]],
    stones: [[3, 2], [3, 3]],
  }),
  lv(35, 4, 'Before Dawn', 'night-35', 18, 4, 3, 6, [
    { type: 'collect', kind: 1, count: 12 },
    { type: 'frost', count: 6 },
  ], { frost: [[1, 2], [1, 3], [3, 1], [3, 4], [5, 2], [5, 3]] }),
  lv(36, 4, 'Full Bloom', 'night-36', 15, 5, 2, 5, [
    { type: 'score', target: 1400 },
    { type: 'weed', count: 4 },
    { type: 'stone', count: 3 },
    { type: 'frost', count: 4 },
  ], {
    weeds: [[1, 0], [1, 5], [6, 2], [6, 3]],
    stones: [[3, 1], [3, 4], [4, 2]],
    frost: [[0, 2], [0, 3], [2, 2], [2, 3]],
  }),
];

function lv(id, world, name, seed, moves, kinds, star2, star3, goals, extra = {}) {
  return {
    id,
    world,
    name,
    seed,
    moves,
    kinds,
    star2,
    star3,
    goals,
    intro: extra.intro || '',
    layout: extra.layout || null,
    weeds: extra.weeds || [],
    stones: extra.stones || [],
    frost: extra.frost || [],
  };
}

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) || null;
}

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

export function starsFor(level, won, movesLeft) {
  if (!won) return 0;
  if (movesLeft >= level.star3) return 3;
  if (movesLeft >= level.star2) return 2;
  return 1;
}

/** Date-seeded daily board. Same calendar day, same garden. */
export function dailyLevel(dateStr) {
  const day = String(dateStr);
  return {
    id: 'daily',
    world: 0,
    name: 'Daily Garden',
    seed: 'daily-' + day,
    moves: 16,
    kinds: 5,
    star2: 4,
    star3: 8,
    goals: [
      { type: 'score', target: 900 },
      { type: 'weed', count: 3 },
    ],
    intro: '',
    layout: null,
    weeds: [[2, 2], [4, 1], [4, 4]],
    stones: [],
    frost: [[1, 3], [5, 2]],
    date: day,
  };
}

export function endlessLevel(seed) {
  return {
    id: 'endless',
    world: 0,
    name: 'Endless Beds',
    seed: String(seed || 'endless'),
    moves: 18,
    kinds: 5,
    star2: 0,
    star3: 0,
    goals: [{ type: 'endless' }],
    intro: '',
    layout: null,
    weeds: [],
    stones: [],
    frost: [],
  };
}

export const FLOWER_NAMES = ['Poppy', 'Bluebell', 'Buttercup', 'Lavender', 'Clover'];
export const FLOWER_GLYPHS = ['●', '▲', '■', '◆', '✚'];
