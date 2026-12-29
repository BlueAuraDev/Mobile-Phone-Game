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

/** Hand-set campaign. `seed` fixes the opening board. Goals are counts, not a score a few taps can beat. */
export const LEVELS = [
  lv(1, 1, 'First Light', 'meadow-1b', 36, 4, 6, 12, [{ type: 'collect', kind: 0, count: 28 }], {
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
  lv(2, 1, 'Open Beds', 'meadow-2b', 34, 4, 5, 10, [{ type: 'collect', kind: 1, count: 28 }]),
  lv(3, 1, 'Wide Blooms', 'meadow-3b', 34, 4, 5, 10, [{ type: 'collect', kind: 2, count: 28 }], {
    intro: 'Bigger groups collect more flowers at once.',
  }),
  lv(4, 1, 'Clover Count', 'meadow-4b', 36, 5, 5, 10, [{ type: 'collect', kind: 4, count: 18 }], {
    intro: 'Collect the clover named in the goal.',
  }),
  lv(5, 1, 'Weed Patch', 'meadow-5b', 36, 4, 5, 10, [
    { type: 'collect', kind: 0, count: 22 },
    { type: 'weed', count: 8 },
  ], {
    intro: 'Weeds leave when you clear flowers beside them.',
    weeds: [[1, 1], [1, 4], [3, 0], [3, 2], [3, 5], [5, 1], [5, 3], [6, 4]],
  }),
  lv(6, 1, 'Beside the Weeds', 'meadow-6b', 36, 5, 5, 10, [
    { type: 'collect', kind: 2, count: 14 },
    { type: 'weed', count: 6 },
  ], { weeds: [[1, 2], [2, 4], [3, 1], [4, 3], [5, 0], [5, 5]] }),
  lv(7, 1, 'Poppy Path', 'meadow-7b', 34, 4, 5, 10, [{ type: 'collect', kind: 0, count: 28 }]),
  lv(8, 1, 'Tight Soil', 'meadow-8b', 32, 5, 4, 8, [
    { type: 'collect', kind: 3, count: 16 },
    { type: 'collect', kind: 1, count: 14 },
  ]),
  lv(9, 1, 'Meadow Gate', 'meadow-9b', 40, 5, 4, 9, [
    { type: 'collect', kind: 2, count: 18 },
    { type: 'weed', count: 8 },
  ], { weeds: [[1, 0], [1, 3], [2, 5], [3, 2], [4, 4], [5, 1], [6, 0], [6, 3]] }),

  lv(10, 2, 'Orchard Dawn', 'orchard-10b', 34, 5, 5, 10, [{ type: 'collect', kind: 1, count: 16 }]),
  lv(11, 2, 'Frost on the Buds', 'orchard-11b', 32, 4, 5, 10, [
    { type: 'collect', kind: 0, count: 22 },
    { type: 'frost', count: 10 },
  ], {
    intro: 'Frost thaws when you clear that flower, or a flower beside it.',
    frost: [[0, 1], [0, 4], [1, 2], [2, 0], [2, 5], [3, 3], [4, 1], [4, 4], [5, 2], [6, 3]],
  }),
  lv(12, 2, 'Bluebell Harvest', 'orchard-12b', 30, 4, 5, 10, [{ type: 'collect', kind: 1, count: 34 }]),
  lv(13, 2, 'Cold Weeds', 'orchard-13b', 32, 5, 4, 9, [
    { type: 'weed', count: 6 },
    { type: 'frost', count: 8 },
    { type: 'collect', kind: 3, count: 24 },
  ], {
    weeds: [[1, 1], [2, 4], [3, 2], [4, 0], [5, 3], [6, 5]],
    frost: [[0, 2], [0, 5], [2, 0], [3, 4], [4, 2], [5, 1], [6, 0], [6, 4]],
  }),
  lv(14, 2, 'Stone Path', 'orchard-14b', 32, 4, 5, 10, [
    { type: 'collect', kind: 2, count: 30 },
    { type: 'stone', count: 4 },
  ], {
    intro: 'Stones need two clears beside them. Flowers cannot fall through.',
    stones: [[2, 1], [2, 4], [4, 2], [5, 3]],
  }),
  lv(15, 2, 'Orchard Climb', 'orchard-15b', 30, 5, 4, 8, [
    { type: 'collect', kind: 0, count: 24 },
    { type: 'stone', count: 4 },
  ], { stones: [[1, 2], [3, 0], [3, 5], [5, 3]] }),
  lv(16, 2, 'Soft Rain', 'orchard-16b', 32, 4, 6, 11, [{ type: 'collect', kind: 3, count: 34 }]),
  lv(17, 2, 'Hard Frost', 'orchard-17b', 30, 5, 3, 7, [
    { type: 'frost', count: 10 },
    { type: 'collect', kind: 4, count: 22 },
  ], { frost: [[0, 0], [0, 3], [1, 5], [2, 2], [3, 0], [3, 4], [4, 1], [5, 3], [6, 2], [6, 5]] }),
  lv(18, 2, 'Orchard Gate', 'orchard-18b', 32, 5, 4, 8, [
    { type: 'collect', kind: 1, count: 22 },
    { type: 'weed', count: 6 },
    { type: 'stone', count: 4 },
  ], {
    weeds: [[1, 1], [1, 4], [4, 0], [4, 5], [6, 2], [6, 3]],
    stones: [[2, 2], [3, 3], [5, 1], [5, 4]],
  }),

  lv(19, 3, 'Glass Light', 'glass-19b', 34, 5, 5, 10, [{ type: 'collect', kind: 2, count: 24 }]),
  lv(20, 3, 'Thick Frost', 'glass-20b', 32, 5, 4, 9, [
    { type: 'frost', count: 12 },
    { type: 'collect', kind: 0, count: 26 },
  ], { frost: [[0, 1], [0, 4], [1, 0], [1, 5], [2, 2], [2, 3], [3, 1], [3, 4], [4, 0], [4, 5], [5, 2], [6, 3]] }),
  lv(21, 3, 'Stone Rows', 'glass-21b', 32, 5, 4, 8, [
    { type: 'stone', count: 5 },
    { type: 'collect', kind: 3, count: 12 },
  ], { stones: [[1, 1], [1, 4], [3, 2], [4, 0], [5, 4]] }),
  lv(22, 3, 'Two Baskets', 'glass-22b', 32, 4, 4, 9, [
    { type: 'collect', kind: 0, count: 32 },
    { type: 'collect', kind: 1, count: 32 },
  ]),
  lv(23, 3, 'Greenhouse Climb', 'glass-23b', 32, 5, 4, 8, [
    { type: 'collect', kind: 4, count: 18 },
    { type: 'weed', count: 8 },
  ], { weeds: [[1, 0], [1, 5], [2, 2], [3, 3], [4, 1], [4, 4], [5, 0], [6, 5]] }),
  lv(24, 3, 'Open Pane', 'glass-24b', 32, 5, 5, 10, [{ type: 'collect', kind: 4, count: 32 }]),
  lv(25, 3, 'Tangled Beds', 'glass-25b', 30, 5, 3, 7, [
    { type: 'frost', count: 8 },
    { type: 'stone', count: 4 },
    { type: 'collect', kind: 2, count: 18 },
  ], {
    frost: [[0, 2], [1, 0], [1, 5], [2, 3], [4, 1], [4, 4], [5, 2], [6, 0]],
    stones: [[2, 1], [3, 4], [5, 0], [5, 5]],
  }),
  lv(26, 3, 'Short Season', 'glass-26b', 28, 5, 3, 7, [
    { type: 'collect', kind: 0, count: 20 },
    { type: 'collect', kind: 3, count: 16 },
  ]),
  lv(27, 3, 'Greenhouse Gate', 'glass-27b', 40, 5, 4, 8, [
    { type: 'collect', kind: 2, count: 22 },
    { type: 'weed', count: 6 },
    { type: 'stone', count: 3 },
  ], {
    weeds: [[1, 2], [2, 0], [3, 4], [4, 1], [5, 5], [6, 2]],
    stones: [[2, 3], [3, 0], [4, 5]],
  }),

  lv(28, 4, 'Moonrise', 'night-28b', 34, 5, 5, 9, [{ type: 'collect', kind: 3, count: 16 }]),
  lv(29, 4, 'Night Weeds', 'night-29b', 32, 5, 4, 8, [
    { type: 'weed', count: 10 },
    { type: 'collect', kind: 1, count: 26 },
  ], { weeds: [[0, 2], [1, 0], [1, 4], [2, 2], [3, 0], [3, 5], [4, 3], [5, 1], [5, 4], [6, 2]] }),
  lv(30, 4, 'Frozen Stones', 'night-30b', 32, 5, 3, 7, [
    { type: 'frost', count: 8 },
    { type: 'stone', count: 4 },
    { type: 'collect', kind: 0, count: 18 },
  ], {
    frost: [[0, 1], [0, 4], [1, 2], [2, 5], [4, 0], [5, 3], [6, 1], [6, 4]],
    stones: [[2, 1], [3, 3], [4, 4], [5, 0]],
  }),
  lv(31, 4, 'Twin Harvest', 'night-31b', 32, 4, 4, 8, [
    { type: 'collect', kind: 2, count: 26 },
    { type: 'collect', kind: 3, count: 26 },
  ]),
  lv(32, 4, 'Long Path', 'night-32b', 30, 5, 3, 7, [
    { type: 'collect', kind: 4, count: 16 },
    { type: 'frost', count: 8 },
  ], { frost: [[0, 0], [1, 3], [2, 5], [3, 1], [4, 4], [5, 0], [5, 5], [6, 2]] }),
  lv(33, 4, 'Quiet Bed', 'night-33b', 32, 4, 5, 10, [{ type: 'collect', kind: 0, count: 34 }]),
  lv(34, 4, 'Last Frost', 'night-34b', 30, 5, 3, 6, [
    { type: 'collect', kind: 1, count: 20 },
    { type: 'weed', count: 6 },
    { type: 'stone', count: 4 },
  ], {
    weeds: [[1, 1], [2, 4], [3, 0], [4, 5], [5, 2], [6, 3]],
    stones: [[2, 2], [3, 3], [4, 1], [5, 4]],
  }),
  lv(35, 4, 'Before Dawn', 'night-35b', 32, 4, 3, 7, [
    { type: 'collect', kind: 1, count: 32 },
    { type: 'frost', count: 10 },
  ], { frost: [[0, 1], [0, 4], [1, 2], [2, 0], [2, 5], [3, 3], [4, 1], [5, 4], [6, 0], [6, 3]] }),
  lv(36, 4, 'Full Bloom', 'night-36b', 38, 5, 3, 7, [
    { type: 'collect', kind: 2, count: 22 },
    { type: 'weed', count: 6 },
    { type: 'stone', count: 4 },
    { type: 'frost', count: 6 },
  ], {
    weeds: [[1, 0], [1, 5], [3, 2], [4, 3], [6, 1], [6, 4]],
    stones: [[2, 1], [2, 4], [5, 2], [5, 3]],
    frost: [[0, 2], [0, 3], [3, 0], [3, 5], [4, 1], [4, 4]],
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
    moves: 30,
    kinds: 5,
    star2: 5,
    star3: 10,
    goals: [
      { type: 'collect', kind: 2, count: 36 },
      { type: 'weed', count: 6 },
    ],
    intro: '',
    layout: null,
    weeds: [[1, 1], [1, 4], [3, 2], [4, 0], [4, 5], [6, 3]],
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
export const FLOWER_PLAIN = ['pink poppies', 'blue bluebells', 'yellow buttercups', 'purple lavender', 'green clover'];
export const FLOWER_GLYPHS = ['●', '▲', '■', '◆', '✚'];

export function goalPhrase(goal) {
  if (goal.type === 'collect') return `collect ${goal.count} ${FLOWER_PLAIN[goal.kind]}`;
  if (goal.type === 'weed') return `clear ${goal.count} weeds`;
  if (goal.type === 'stone') return `break ${goal.count} stones`;
  if (goal.type === 'frost') return `thaw ${goal.count} frosted flowers`;
  if (goal.type === 'score') return `score ${goal.target}`;
  return '';
}

export function goalSentence(level) {
  const bits = level.goals.map(goalPhrase).filter(Boolean);
  const goal = bits.length ? bits.join(' and ') : 'keep the beds blooming';
  return `Goal: ${goal} in ${level.moves} moves.`;
}
