/**
 * Bloom Run — all player-facing copy (English).
 *
 * Every string a player can read lives in this one object so tone can be
 * reviewed in a single place. Tone rules (docs/DESIGN.md → Copy tone):
 *   - warm, short, zero guilt
 *   - never mention streaks, days missed, failure, or "game over"
 *   - a lost run is a "Season ended", nothing more
 *
 * Strings may contain `{name}` placeholders; use `fmt()` to fill them in.
 */

export const T = {
  app: {
    title: 'Bloom Run',
    tagline: 'Tap, clear, bloom.',
  },

  // ----- shared buttons -------------------------------------------------
  buttons: {
    back: 'Back',
    done: 'Done',
    close: 'Close',
    continue: 'Continue',
    skip: 'Skip',
    resume: 'Resume',
    home: 'Home',
    settings: 'Settings',
    pause: 'Pause',
    cancel: 'Cancel',
    tapToContinue: 'Tap anywhere to continue',
  },

  // ----- HUD (top status bar + bottom bar) ------------------------------
  hud: {
    board: 'Board {n} of {total}',
    moves: '{n} moves',
    move: '1 move',
    movesInfinite: 'Zen',
    zenLabel: 'Zen Garden',
    scoreOf: '{score} / {target}',
    scoreOnly: '{score}',
    emptySlot: 'Empty charm slot',
    charmSlot: 'Charm: {name}',
    menu: 'Pause and menu',
    bloom: 'Bloom!',
    onboardingTap: 'Tap a group of matching flowers',
    gentleSoil: 'Gentle soil',
    reshuffled: 'No matches left, so the garden rearranged itself',
  },

  // ----- Home -----------------------------------------------------------
  home: {
    title: 'Bloom Run',
    subtitle: 'A pocket garden. Eight small boards. Stop whenever you like.',
    continue: 'Continue',
    continueHint: 'Board {n} of {total} · {moves} moves left',
    continueHintOneMove: 'Board {n} of {total} · 1 move left',
    continueHintZen: 'Back to the Zen Garden',
    continueHintDaily: 'Daily garden · board {n} of {total}',
    season: 'Season',
    seasonHint: 'A fresh run of eight boards',
    seasonHintFresh: 'Start fresh. Seeds from this run are kept.',
    daily: 'Daily',
    dailyHint: 'Today’s garden, the same for everyone',
    dailyBest: 'Best today: {seeds} seeds',
    zen: 'Zen Garden',
    zenHint: 'No targets, no limits. Just tap.',
    charmBook: 'Charm Book',
    settings: 'Settings',
    lifetimeSeeds: '{seeds} seeds gathered',
    lifetimeSeedsOne: '1 seed gathered',
    lifetimeSeedsNone: 'Your first seeds are waiting',
  },

  // ----- Recap (return mid-run) -----------------------------------------
  recap: {
    title: 'Welcome back',
    board: 'Board {n} of {total}',
    charms: '{n} charms',
    charmOne: '1 charm',
    charmsNone: 'No charms yet',
    moves: '{n} moves left',
    moveOne: '1 move left',
    score: '{score} / {target}',
    daily: 'Daily garden',
    zen: 'Zen Garden',
    continue: 'Continue',
    fresh: 'Start fresh',
  },

  // ----- Charm draft ----------------------------------------------------
  draft: {
    title: 'Pick a charm',
    firstVisit: 'Charms change how you score. Pick one, it’s yours for the run.',
    skip: 'Skip for now',
    rarity: { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' },
  },

  // ----- Replace (all five slots full) ----------------------------------
  replace: {
    title: 'Room for one more?',
    body: 'Your charm pouch is full. Swap one for {name}, or keep what you have.',
    incoming: 'New charm',
    held: 'Your charms',
    pick: 'Tap a charm to swap it out',
    skip: 'Keep my charms',
  },

  // ----- Board won ------------------------------------------------------
  boardWon: {
    title: 'Board {n} cleared',
    fullBloom: 'Full Bloom!',
    seeds: '+{seeds} seeds',
    leftover: '{n} moves to spare',
    leftoverOne: '1 move to spare',
    leftoverNone: 'Right on the line',
    tap: 'Tap to continue',
  },

  // ----- Run end (win or season end) ------------------------------------
  runEnd: {
    titleWon: 'Full Bloom',
    titleEnded: 'Season ended',
    subtitleWon: 'All eight boards, in bloom.',
    subtitleEnded: 'Every seed you gathered is yours to keep.',
    subtitleZen: 'Thanks for sitting in the garden.',
    seeds: 'Seeds earned',
    bestGroup: 'Best group',
    bestGroupValue: '{k} flowers',
    boardsCleared: 'Boards cleared',
    playedToday: 'You played {n} min today.',
    playedTodayOne: 'You played 1 min today.',
    playedTodayShort: 'You played under a minute today.',
    goodStop: 'Good place to stop.',
    nextUnlock: '{n} more seeds unlock something new',
    nextUnlockOne: '1 more seed unlocks something new',
    unlockCharm: 'New charm: {name}',
    unlockPalette: 'New palette: {name}',
    unlockNext: 'Next',
    replant: 'Replant',
    home: 'Home',
    gentleNext: 'Next season: gentle soil (targets eased 10%)',
  },

  // ----- Settings -------------------------------------------------------
  settings: {
    title: 'Settings',
    sound: 'Sound',
    haptics: 'Haptics',
    reduceEffects: 'Reduce effects',
    reduceEffectsHint: 'Fewer particles and flashes',
    largeText: 'Large text',
    palette: 'Palette',
    paletteLocked: '{seeds} seeds',
    paletteLockedLabel: 'Unlocks at {seeds} seeds',
    reset: 'Reset everything',
    resetConfirmTitle: 'Reset everything?',
    resetConfirmBody: 'Clears your run, seeds and settings on this device. There’s no undo.',
    resetYes: 'Yes, reset',
    resetNo: 'Keep everything',
    on: 'On',
    off: 'Off',
    back: 'Back',
  },

  palettes: {
    meadow: 'Meadow',
    dusk: 'Dusk',
    tidepool: 'Tidepool',
    night: 'Night Garden',
  },

  // ----- Charm book -----------------------------------------------------
  charmBook: {
    title: 'Charm Book',
    unlockedCount: '{n} of {total} charms found',
    locked: 'Unlocks at {seeds} seeds',
    held: 'In your pouch',
    starter: 'Starter',
    howToPlay: 'How to play',
    rules: [
      'Tap a group of two or more matching flowers to clear it.',
      'Bigger groups score much more. Six or more is a Bloom.',
      'Reach the target before your ten moves run out to win the board.',
      'Between boards, pick a charm. Charms stack and change how you score.',
    ],
    glyphKey: 'Flower key',
    flowers: ['Poppy', 'Bluebell', 'Buttercup', 'Lavender', 'Clover', 'Wild'],
    wildNote: 'Wild matches any flower.',
  },

  // ----- Zen pause ------------------------------------------------------
  zenPause: {
    title: 'Paused',
    body: 'The garden will wait.',
    resume: 'Back to the garden',
    settings: 'Settings',
    charmBook: 'Charm Book',
    home: 'Home',
    playedToday: 'You have played {n} min today.',
    playedTodayOne: 'You have played 1 min today.',
    playedTodayShort: 'You have played under a minute today.',
  },

  // ----- Generic pause (season/daily) -----------------------------------
  pause: {
    title: 'Paused',
    body: 'Everything is saved. Come back any time.',
    resume: 'Resume',
    settings: 'Settings',
    charmBook: 'Charm Book',
    home: 'Home',
  },

  // ----- Accessibility labels (screen readers) --------------------------
  a11y: {
    tile: '{flower}, row {row}, column {col}',
    board: 'Flower board',
    targetProgress: 'Progress to target',
    screen: 'Dialog',
    closeOverlay: 'Close',
    toggle: '{label}, {state}',
  },
};

/**
 * Fill `{placeholders}` in a template string.
 * Missing values are left as-is so a typo never throws.
 */
export function fmt(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (m, key) =>
    key in vars && vars[key] != null ? String(vars[key]) : m
  );
}

/**
 * Convenience plural helper: pick singular/plural template by count.
 * plural(T.hud.move, T.hud.moves, 3) → "3 moves"
 */
export function plural(one, many, n, extra = {}) {
  return fmt(n === 1 ? one : many, { n, ...extra });
}

export default T;
