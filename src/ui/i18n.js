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
    moves: '{n} moves left',
    move: '1 move left',
    movesInfinite: 'Zen',
    targetCaption: 'Target',
    zenLabel: 'Zen Garden',
    scoreOf: '{score} / {target}',
    scoreOnly: '{score}',
    emptySlot: 'Empty charm slot',
    charmSlot: 'Charm: {name}',
    menu: 'Pause and menu',
    bloom: 'Bloom!',
    // First-run coach lines (≤ 9 words each, docs/FIRST_RUN_UX.md §1).
    coachTap: 'Tap any group of 2+ matching flowers',
    coachFill: 'Fill the bar before your moves run out',
    gentleSoil: 'Gentle soil',
    reshuffled: 'No matches left, so the garden rearranged itself',
    // Score-pop breakdown line: "+320  Sunlight ×2 · Hive +60 · +1"
    popMult: '{name} ×{mult}',
    popAdd: '{name} +{add}',
    popMore: '+{n}',
    popSep: ' · ',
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
    subtitle: 'Charms change how you score. One pick, kept for the whole run.',
    skip: 'Skip for now',
    take: 'Take',
    rarity: { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' },
    whatAreCharms: 'What are charms?',
    explainerTitle: 'Charms',
    explainer: [
      'Charms change how you score for the rest of the run.',
      'They stack: every charm you hold applies to every clear it fits.',
      'You can hold up to five. A sixth asks you to swap one out.',
      'The Charm Book lists all 24, found or not, with their rules.',
    ],
    explainerClose: 'Got it',
    // Example lines, computed from the charm hooks (screens.js fills the numbers).
    flowersPlural: ['poppies', 'bluebells', 'buttercups', 'lavender', 'clover', 'wilds'],
    exColour: 'A group of 4 {flowers}: {before} → {after}',
    exFirstClear: 'First clear of a board, 4 flowers: {before} → {after}',
    exBloom: 'A Bloom of 6: {before} → {after}',
    exBiggest: 'A group of 6, your biggest yet: {before} → {after}',
    exPair: 'A pair: {before} → {after}',
    exColumn: 'A whole column of 7: {before} → {after}',
    exTwin: 'Two groups of 4 in a row: {before} → {after}',
    exMoon: 'A group of 4 with 3 charms held: {before} → {after}',
    exAny: 'A group of 4: {before} → {after}',
    exMoves: 'Every board: {before} → {after} moves',
    exTarget: 'Board 1 target: {before} → {after}',
    exSeedsPerMove: '3 moves to spare: {before} → {after} seeds',
    exCarry: 'Finish 200 over target: +{carry} points next board',
    exRefund: 'A Bloom of 6 gives its move back',
    exSpawnWild: 'A Bloom of 6 leaves a Wild behind',
    exPlantWild: 'Clears 3, 6, 9… each plant a Wild',
    exSeedBank: 'Score 400 on a board: +{seeds} seeds',
    exCompost: 'A lone flower turns Wild for one move',
    exHint: 'Your best group is ringed on the board',
    exRainbow: 'A Wild in a group counts as every colour',
    exShuffle: 'One tile changes colour after each clear',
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
    title: 'Board {n} cleared!',
    fullBloom: 'Full Bloom!',
    filled: 'You filled the bar.',
    seeds: '+{seeds} seeds',
    line: '+{seeds} seeds · {n} moves spare',
    lineOne: '+{seeds} seeds · 1 move spare',
    lineNone: '+{seeds} seeds · right on the line',
    leftover: '{n} moves to spare',
    leftoverOne: '1 move to spare',
    leftoverNone: 'Right on the line',
    // (no tap-anywhere dismissal: the card has an explicit button)
    firstTime: 'Next, pick a charm. Charms boost your score for the rest of the run.',
    seedsHint: 'Seeds unlock new charms and palettes. You never lose them.',
    pickCharm: 'Pick a charm',
    nextBoard: 'Next board',
  },

  // ----- Run end (win or season end) ------------------------------------
  runEnd: {
    titleWon: 'Full Bloom',
    titleEnded: 'Season ended',
    subtitleWon: 'All eight boards, in bloom.',
    subtitleEnded: 'Every seed you gathered is yours to keep.',
    outOfMoves: 'Out of moves on board {n}. The target was {target}; you reached {score}.',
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
    replantHint: 'Start a new season',
    replantHintDaily: 'Replay today’s garden',
    home: 'Home',
    gentleNext: 'Gentle soil is on for your next run (targets eased 10%).',
  },

  // ----- Settings -------------------------------------------------------
  settings: {
    title: 'Settings',
    sound: 'Sound',
    haptics: 'Haptics',
    hapticsUnavailable: 'Not available on this device',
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
      'Tap any group of 2+ matching flowers to clear it.',
      'Fill the bar before your moves run out to clear the board.',
      'Clear the board, then pick a charm. Charms boost your score for the rest of the run.',
      'Charms stack and you can hold up to five. This book lists them all.',
      'Bigger groups score much more. Six or more is a Bloom.',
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
