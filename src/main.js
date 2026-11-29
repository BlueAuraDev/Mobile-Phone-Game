/**
 * Bloom Run — controller (src/main.js).
 *
 * The only module that knows about every layer. It:
 *   - boots: loads settings / profile / run from storage (repairing or
 *     discarding a save the engine could not play), applies the palette and
 *     accessibility classes, registers the service worker, then shows the
 *     recap card (run in progress) or the home screen;
 *   - turns every engine `step()` result into board animations, effects,
 *     sounds, haptics and overlay screens;
 *   - saves the run after every step and the profile after every run;
 *   - keeps the profile (lifetime seeds, runs, Full Blooms, bests, Gentle soil);
 *   - banks the seeds of a live run before it is replaced ("nothing is ever
 *     lost by stopping");
 *   - exposes `window.__bloom` for the e2e smoke test when `?test` is set.
 *
 * Input timing: the engine is synchronous, so a tap is applied the instant it
 * lands whenever the board on screen matches the engine grid. While a clear
 * is animating (pop + fall, ~450 ms) the board is `busy`: taps made then are
 * queued (oldest first, up to MAX_PENDING_TAPS) and replayed one per paint,
 * each remapped through the gravity moves of every step it straddles, so the
 * tile the player aimed at is the tile that clears. A tap beyond the queue
 * gets a shake + tick, never silence. The only taps deliberately ignored are
 * the ~300 ms after an overlay closes: the second half of a double-tap on a
 * card must not land on the board underneath.
 *
 * Robustness: every animation chain is guarded by a watchdog that re-renders
 * from state if a paint is overdue, and a chain bails out (resolving any
 * board-won card it is waiting on) when the run it belongs to is replaced.
 *
 * Contracts: docs/ARCHITECTURE.md. Engine is pure; this file owns all time
 * (Date via the session clock), randomness for seeds, and the DOM wiring.
 */

import { newRun, step, hintIndex, hintGroup, hasMove, targetFor, BOARDS_PER_RUN } from './engine/run.js';
import { makeRng } from './engine/rng.js';
import { CHARMS, charmById, applyScore } from './engine/charms.js';
import { UNLOCKS, unlockedFor, newlyUnlocked } from './engine/unlocks.js';
import { WILD, COLS, ROWS } from './engine/grid.js';
import { mountBoard, mountHud } from './ui/board.js';
import { mountScreens } from './ui/screens.js';
import { makeFx } from './ui/fx.js';
import { T } from './ui/i18n.js';
import { KEYS, load, save, remove } from './platform/storage.js';
import { makeAudio } from './platform/audio.js';
import { makeHaptics } from './platform/haptics.js';
import { makeSessionClock } from './platform/time.js';

// ---------------------------------------------------------------------------
// Defaults & persisted state
// ---------------------------------------------------------------------------

/** `?test` in the URL enables the e2e hook (window.__bloom). */
const TEST_MODE = location.search.includes('test');

const defaultSettings = () => ({
  sound: true,
  haptics: true,
  reduceEffects: false,
  largeText: false,
  palette: 'meadow',
});

const defaultProfile = () => ({
  lifetimeSeeds: 0,
  runs: 0,
  fullBlooms: 0,
  bestSeason: 0,
  dailyBest: null, // { date: 'YYYY-MM-DD', seeds }
  consecutiveLosses: 0,
  playedMsByDay: {},
  // Extras (additive): first-run coach done, first board-cleared card
  // explained, first draft seen (legacy), and unlocks earned by banking an
  // abandoned run that still need announcing.
  onboarded: false,
  boardWonExplained: false,
  draftSeen: false,
  pendingUnlocks: [],
});

/** Merge a loaded object over defaults so new fields never come back undefined. */
function withDefaults(loaded, defaults) {
  return loaded && typeof loaded === 'object' ? { ...defaults, ...loaded } : defaults;
}

const PHASES = ['play', 'draft', 'replace', 'won', 'ended'];
const MODES = ['season', 'daily', 'zen'];

/**
 * Validate and repair a saved run so the engine and the render path can
 * rely on its shape. Returns null when the save is unusable (no grid, unknown
 * phase, an rng the engine cannot restore): such a save is discarded rather
 * than crashing boot on every launch. Missing or non-numeric counters are
 * defaulted; a malformed `charms` becomes [].
 */
function normaliseRun(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const grid = raw.grid;
  if (!grid || !Array.isArray(grid.cells) || grid.cells.length !== COLS * ROWS) return null;
  if (!grid.cells.every((v) => Number.isInteger(v) && v >= -1 && v <= WILD)) return null;
  if (!PHASES.includes(raw.phase)) return null;
  try {
    makeRng.from(raw.rng);
  } catch {
    return null;
  }
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const s = { ...raw, grid: { cols: COLS, rows: ROWS, cells: grid.cells.slice() } };
  s.mode = MODES.includes(s.mode) ? s.mode : 'season';
  s.charms = Array.isArray(s.charms) ? s.charms.filter((id) => !!charmById(id)) : [];
  s.draft = Array.isArray(s.draft) ? s.draft : null;
  s.unlockedCharmIds = Array.isArray(s.unlockedCharmIds) ? s.unlockedCharmIds : undefined;
  s.boardIndex = Math.max(0, Math.min(BOARDS_PER_RUN - 1, num(s.boardIndex, 0) | 0));
  s.score = num(s.score, 0);
  s.totalScore = num(s.totalScore, 0);
  s.seeds = num(s.seeds, 0);
  if (s.mode === 'zen') {
    s.moves = Infinity;
    s.target = Infinity;
  } else {
    s.moves = num(s.moves, 0);
    s.target = num(s.target, targetFor(s.boardIndex, !!s.gentle));
  }
  for (const k of ['boardMoveIndex', 'lastK', 'maxKThisBoard', 'pollenCounter', 'carryScore', 'bestGroup', 'carriedIn']) {
    s[k] = num(s[k], 0);
  }
  s.stats = { clears: 0, blooms: 0, ...(s.stats && typeof s.stats === 'object' ? s.stats : {}) };
  s.gentle = !!s.gentle;
  if (s.phase === 'replace' && typeof s.pendingCharm !== 'string') s.phase = 'play';
  if (s.phase === 'draft' && !s.draft) s.phase = 'play';
  return s;
}

/** 'won' and 'ended' are terminal: the run is over, nothing to resume. */
const isTerminal = (s) => !s || s.phase === 'won' || s.phase === 'ended';

/**
 * `settings` is shared by reference with fx.js and screens.js, so it is
 * mutated in place (never reassigned). `profile` and `state` are ours alone.
 */
const settings = withDefaults(load(KEYS.settings, null), defaultSettings());
let profile = withDefaults(load(KEYS.profile, null), defaultProfile());
if (!Array.isArray(profile.pendingUnlocks)) profile.pendingUnlocks = [];
let state = normaliseRun(load(KEYS.run, null));

// ---------------------------------------------------------------------------
// Platform + UI
// ---------------------------------------------------------------------------

const audio = makeAudio();
const haptics = makeHaptics();
const clock = makeSessionClock();

const html = document.documentElement;
const hud = mountHud(document, { charmById });
const board = mountBoard(document.getElementById('board'), { onTap });
const fx = makeFx(document.getElementById('fx'), { audio, haptics, settings });
const screens = mountScreens(document.getElementById('screens'), {
  settings,
  charmById,
  charms: CHARMS,
  unlocks: UNLOCKS,
  onSettings,
  onUiTap: () => fx.tapUi(),
  applyScore,
});
const menuBtn = document.getElementById('menu-btn');
const charmSlots = document.getElementById('charms');
const boardEl = document.getElementById('board');

// ----- Input timing (see header) ------------------------------------------
/** True while the board on screen is behind the engine (a clear is animating). */
let busy = false;
/** Steps dispatched / steps whose final grid has been painted. */
let dispatchedNo = 0;
let paintedNo = 0;
/** Number of the step whose final grid the DOM currently shows. */
let shownStep = 0;
/** Taps made while busy, oldest first: { index, pointer, asOf } (asOf = shownStep when tapped). */
let pendingTaps = [];
const MAX_PENDING_TAPS = 4;
/** Per-step remaps for queued taps: stepNo → { cleared:Set, moves:Map(from→to), shuffled }. */
const remaps = new Map();
/** Serialises event handling so two quick steps never interleave animations. */
let queue = Promise.resolve();
/** Board taps before this time are ignored (an overlay just closed). */
let ignoreTapsUntil = 0;
const HIDE_GRACE_MS = 300;
/** A menu / charm-slot action requested while busy; run at the next paint instead of dropped. */
let afterPaint = null;
/** Bumped whenever the live run is replaced so an in-flight chain bails out. */
let runGen = 0;
/** Resolver of the board-won card the current chain is waiting on (null otherwise). */
let pendingCardResolve = null;
/** Watchdog (docs/FIRST_RUN_UX.md §7): re-render from state if a paint is overdue. */
let watchdog = null;
const WATCHDOG_MS = 600;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Push the settings object onto the document and the platform layer. */
function applySettings() {
  const unlockedPalettes = unlockedFor(profile.lifetimeSeeds).palettes;
  const palette = settings.palette || 'meadow';
  // 'night' (UI id) and 'night-garden' (unlock id) both select the same CSS.
  const canon = palette === 'night' ? 'night-garden' : palette;
  html.dataset.palette = unlockedPalettes.includes(canon) ? palette : 'meadow';
  html.classList.toggle('large-text', !!settings.largeText);
  html.classList.toggle('reduce-effects', !!settings.reduceEffects);
  board.setReduceEffects(!!settings.reduceEffects);
  audio.setEnabled(settings.sound !== false);
  haptics.setEnabled(settings.haptics !== false);
}

/** screens.js calls this with a partial patch from the Settings screen. */
function onSettings(patch) {
  Object.assign(settings, patch || {});
  save(KEYS.settings, settings);
  applySettings();
}

// ---------------------------------------------------------------------------
// Persistence helpers
// ---------------------------------------------------------------------------

/** Save the live run, or clear the slot when the run is over / absent. */
function saveRun() {
  if (state && !isTerminal(state)) save(KEYS.run, state);
  else remove(KEYS.run);
}

/** Flush session time into the profile and save it. */
function saveProfile() {
  clock.tick(profile);
  save(KEYS.profile, profile);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function updateHud(s = state) {
  if (!s) return;
  hud.update({
    boardIndex: s.boardIndex,
    moves: s.moves,
    score: s.score,
    target: s.target,
    charms: s.charms,
    mode: s.mode,
    gentle: !!s.gentle,
  });
}

/** Lantern: ring the best group while the board is playable. */
function refreshHint(s = state) {
  const lantern = !!s && s.phase === 'play' && s.charms.some((id) => {
    const c = charmById(id);
    return !!(c && c.hooks && c.hooks.hint);
  });
  board.setHint(lantern ? hintIndex(s) : null);
}

/** Paint the whole board + HUD from the current state (the DOM is now current). */
function renderAll() {
  if (!state) return;
  board.render(state.grid);
  updateHud(state);
  refreshHint(state);
  shownStep = dispatchedNo;
}

/** Drop every tile in from above (fresh board). */
function animateBoardIn(grid = state && state.grid) {
  if (!grid) return Promise.resolve();
  const spawned = grid.cells.map((_, i) => i);
  return board.animateFall({ moves: [], spawned });
}

/**
 * First-run coach (docs/FIRST_RUN_UX.md §1): three beats on board 1 of a
 * player's first-ever Season or Daily run, never for returning players.
 *   Beat 1  before the first clear: "Tap any group of 2+ matching flowers"
 *           and the whole best group pulses (stays until a clear lands, so a
 *           missed first tap still has something to aim for).
 *   Beat 2  after the first clear: "Fill the bar before your moves run out"
 *           and the target bar + moves label pulse once.
 *   Beat 3  the bar fills: the board-cleared card explains what comes next.
 * Coach lines never block input. `profile.onboarded` is set once the first
 * board is won or the run ends.
 */
function coachActive(s = state) {
  return !!s && !profile.onboarded && (profile.runs | 0) === 0 && s.mode !== 'zen' && s.boardIndex === 0;
}

/** Beat 1 (or nothing): called whenever the board becomes visible. */
function maybeOnboard() {
  const show = coachActive() && state.phase === 'play';
  if (show && (state.stats.clears | 0) === 0) {
    board.pulse(hintGroup(state));
    hud.toast(T.hud.coachTap);
  } else {
    board.pulse(null);
    if (!show) hud.toast(null);
  }
}

/** Beat 2: right after the first clear of the first board. */
function coachAfterFirstClear(s) {
  if (!coachActive(s) || (s.stats.clears | 0) !== 1) return;
  board.pulse(null);
  hud.toast(T.hud.coachFill, 6000);
  hud.highlightGoal();
}

function endOnboarding() {
  if (!profile.onboarded) {
    profile.onboarded = true;
    saveProfile();
  }
  board.pulse(null);
  hud.toast(null);
}

// ---------------------------------------------------------------------------
// Dispatch: engine step → save → animate events
// ---------------------------------------------------------------------------

/**
 * Apply an action to the engine. The state and HUD update synchronously
 * (score is visible at once); animations and screens follow in order.
 * @param {object} action engine action
 * @param {{x:number,y:number}} [pointer] client coords of the tap, for fx
 */
function dispatch(action, pointer = null) {
  if (!state) return null;
  const result = step(state, action);
  state = result.state;
  saveRun();
  updateHud(state);
  const snapshot = state;
  const n = ++dispatchedNo;
  const gen = runGen;
  busy = true;
  // A long fuse here: the chain may still be queued behind the previous one.
  armWatchdog(n, WATCHDOG_MS * 3);
  queue = queue
    .then(() => handleEvents(n, result.events, pointer, snapshot, gen))
    .catch((err) => console.error('[bloom] event handling failed', err));
  return result;
}

/**
 * Watchdog: if step `n` has not painted within `ms` and no screen is open,
 * paint the live state and unlock input, so a lost animation callback can
 * never freeze the board. A screen (card) legitimately waits for the player,
 * so the check is simply re-armed while one is open.
 */
function armWatchdog(n, ms = WATCHDOG_MS) {
  clearTimeout(watchdog);
  watchdog = setTimeout(() => {
    if (!busy || paintedNo >= n) return;
    if (screens.currentName()) { armWatchdog(n); return; }
    console.warn('[bloom] watchdog: animation chain overdue, re-rendering from state');
    if (state && state.grid) {
      board.render(state.grid, { force: true });
      updateHud(state);
      refreshHint(state);
    }
    shownStep = dispatchedNo;
    painted(dispatchedNo);
  }, ms);
}

/** Overlay closing → the board is live again, after a short grace (see header). */
function hideScreens() {
  cancelPendingCard();
  screens.hide();
  ignoreTapsUntil = performance.now() + HIDE_GRACE_MS;
  if (boardEl) {
    boardEl.classList.add('settling');
    setTimeout(() => { if (performance.now() >= ignoreTapsUntil) boardEl.classList.remove('settling'); }, HIDE_GRACE_MS + 10);
  }
}

/** Every screen goes through here so a pending board-won card is never orphaned. */
function showScreen(name, props) {
  if (name !== 'boardWon') cancelPendingCard();
  fx.clearPops(); // a fading score pop must not render over the card
  return screens.show(name, props);
}

/** Resolve (as "not acknowledged") the board-won card a chain is waiting on. */
function cancelPendingCard() {
  const resolve = pendingCardResolve;
  pendingCardResolve = null;
  if (resolve) resolve(false);
}

/** The live run is being replaced: any in-flight chain must stop touching the board. */
function cancelChain() {
  runGen += 1;
  cancelPendingCard();
  pendingTaps = [];
  remaps.clear();
  afterPaint = null;
}

/** Board tap from board.js (pointerdown). */
function onTap(index, pointer) {
  if (!state) return;
  // The second half of a double-tap on a card that just closed: not a move.
  if (performance.now() < ignoreTapsUntil) return;
  const p = pointer ? { x: pointer.x, y: pointer.y } : null;
  if (busy) {
    if (pendingTaps.length < MAX_PENDING_TAPS) {
      pendingTaps.push({ index, pointer: p, asOf: shownStep });
    } else {
      // Beyond the queue: say so (shake + tick) rather than drop it silently.
      board.shake(index);
      fx.invalid();
    }
    return;
  }
  dispatch({ type: 'tap', index }, p);
}

/**
 * The board now shows step `n`'s final grid: unlock input, run a deferred
 * menu action, or replay the oldest queued tap (remapped through every step
 * it straddles). The rest of the queue replays at the following paints.
 */
function painted(n) {
  paintedNo = Math.max(paintedNo, n);
  if (paintedNo !== dispatchedNo) return;
  busy = false;
  clearTimeout(watchdog);
  const act = afterPaint;
  afterPaint = null;
  if (act) {
    pendingTaps = [];
    remaps.clear();
    // Moot if this step ended the board: the card / run-end screen follows anyway.
    if (state && state.phase === 'play') act();
    return;
  }
  if (!state || state.phase !== 'play' || screens.currentName()) {
    pendingTaps = [];
    remaps.clear();
    return;
  }
  while (pendingTaps.length) {
    const tap = pendingTaps.shift();
    let index = tap.index;
    let dropped = false;
    for (let j = tap.asOf + 1; j <= paintedNo && !dropped; j++) {
      const r = remaps.get(j);
      if (!r) continue;
      // A rearranged board cannot be mapped: the intent is gone with it.
      if (r.shuffled || r.cleared.has(index)) dropped = true;
      else if (r.moves.has(index)) index = r.moves.get(index);
    }
    if (dropped) continue;
    dispatch({ type: 'tap', index }, tap.pointer);
    return; // busy again; the remaining taps replay at the next paint
  }
  remaps.clear();
}

async function handleEvents(n, events, pointer, s, gen) {
  const runWon = events.some((e) => e.type === 'runWon');
  const hasDraft = events.some((e) => e.type === 'draft');
  const clearEv = events.find((e) => e.type === 'clear');
  const fallEv = events.find((e) => e.type === 'fall');
  const reshuffleEv = events.find((e) => e.type === 'reshuffle');
  if (clearEv || reshuffleEv) {
    remaps.set(n, {
      cleared: new Set(clearEv ? clearEv.indices : []),
      moves: new Map((fallEv ? fallEv.moves : []).map((m) => [m.from, m.to])),
      shuffled: !!reshuffleEv,
    });
  }
  // The last event that paints the step's final grid.
  let lastPaint = -1;
  events.forEach((e, i) => { if (e.type === 'fall' || e.type === 'reshuffle' || e.type === 'boardStart') lastPaint = i; });
  let paintedHere = false;
  const flags = {
    n,
    runWon,
    hasDraft,
    reshuffleEv,
    cancelled: false,
    /** The DOM now shows this step's final grid. */
    shown: () => { shownStep = Math.max(shownStep, n); },
    paint: (i) => { if (i === lastPaint) { paintedHere = true; painted(n); } },
  };
  try {
    for (let i = 0; i < events.length; i++) {
      if (gen !== runGen || flags.cancelled) break; // the run was replaced / the card was taken down
      armWatchdog(n);
      await handleEvent(events[i], i, pointer, s, flags);
    }
  } finally {
    // Sync the final look with this step's state (later steps paint their own).
    if (gen === runGen && !flags.cancelled && s && s.grid && !isTerminal(s)) {
      board.render(s.grid);
      refreshHint(s);
      flags.shown();
    }
    if (!paintedHere) painted(n);
  }
}

async function handleEvent(ev, i, pointer, s, flags) {
  switch (ev.type) {
    case 'invalid': {
      if (Number.isInteger(ev.index)) board.shake(ev.index);
      fx.invalid();
      break;
    }

    case 'clear': {
      coachAfterFirstClear(s);
      const at = pointer || board.tileCenter(ev.at);
      if (s.mode === 'zen') {
        // Zen keeps the visuals but swaps the chord for a slow ambient pad.
        fx.scorePop(at.x, at.y, `+${ev.points}`, ev.bloom);
        fx.burst(at.x, at.y, ev.kind, ev.bloom ? 26 : 8 + ev.k * 2);
        fx.sound('zenChord', ev.k);
        fx.haptic(ev.bloom ? 'bloom' : 'tap');
      } else {
        // The pop names the charms that applied; their slots bump.
        fx.clear(ev, at.x, at.y);
        if (Array.isArray(ev.breakdown) && ev.breakdown.length) hud.bumpSlots(ev.breakdown.map((b) => b.charmId));
      }
      await board.animateClear(ev.indices, ev.at);
      break;
    }

    case 'fall': {
      // If the board was reshuffled in this same step, show the dead grid
      // falling into place first; the reshuffle event then swaps it out.
      const dead = flags.reshuffleEv && Array.isArray(flags.reshuffleEv.from) ? flags.reshuffleEv.from : null;
      board.render(dead ? { ...s.grid, cells: dead } : s.grid);
      if (!dead) flags.shown();
      // Input stays locked until the tiles rest, so a tap lands on the tile
      // the player sees, not on one passing under the finger.
      await board.animateFall(ev);
      flags.paint(i);
      break;
    }

    case 'wild': {
      // Pollen / Bumblebee / Compost planted a Wild: paint it, then sparkle.
      board.render(s.grid);
      const c = board.tileCenter(ev.index);
      fx.burst(c.x, c.y, WILD, 10);
      break;
    }

    case 'shuffle': {
      board.render(s.grid);
      const c = board.tileCenter(ev.index);
      fx.burst(c.x, c.y, ev.kind, 6);
      break;
    }

    case 'reshuffle': {
      // No matches were left: fade the dead board out, drop the rearranged one in.
      const all = s.grid.cells.map((_, k) => k);
      await board.animateClear(all, null);
      board.render(s.grid);
      flags.shown();
      hud.toast(T.hud.reshuffled, 2400);
      fx.sound('tapUi');
      await animateBoardIn(s.grid);
      flags.paint(i);
      break;
    }

    case 'boardWon': {
      endOnboarding(); // beat 3 is the card itself
      hud.flashWon();
      fx.boardWon();
      // On the final board the Full Bloom card follows at once; skip the
      // intermediate card so the player is not asked to tap through twice.
      if (!flags.runWon) {
        const acknowledged = await showBoardWon(ev, flags.hasDraft);
        if (!acknowledged) flags.cancelled = true;
      }
      break;
    }

    case 'draft': {
      showDraft(ev.options);
      break;
    }

    case 'replace': {
      showReplace(ev.incoming);
      break;
    }

    case 'boardStart': {
      hideScreens();
      renderAll();
      flags.shown();
      // Stay busy until the drop-in has landed (no move spent on falling tiles).
      await animateBoardIn();
      flags.paint(i);
      break;
    }

    case 'runWon': {
      endOnboarding();
      fx.runWon();
      endRun(true, s);
      break;
    }

    case 'runEnded': {
      endOnboarding();
      fx.runEnded();
      endRun(false, s);
      break;
    }

    default:
      break;
  }
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------

/**
 * Board-won card (docs/FIRST_RUN_UX.md §3). Resolves true when the player
 * presses its button, false if the card is taken down by something else
 * (the chain then stops). The first one carries the extra explainer line.
 */
function showBoardWon(ev, hasDraft) {
  return new Promise((resolve) => {
    showScreen('boardWon', {
      boardIndex: ev.boardIndex,
      seedsEarned: ev.seedsEarned,
      leftoverMoves: ev.leftoverMoves,
      fullBloom: ev.boardIndex >= BOARDS_PER_RUN - 1,
      firstTime: !profile.boardWonExplained,
      hasDraft: !!hasDraft,
      onNext: () => {
        if (!profile.boardWonExplained) {
          profile.boardWonExplained = true;
          saveProfile();
        }
        resolve(true);
      },
    });
    pendingCardResolve = resolve;
  }).finally(() => { pendingCardResolve = null; });
}

function showDraft(options) {
  showScreen('draft', {
    options,
    onPick: (id) => dispatch({ type: 'pickCharm', id }),
    onSkip: () => dispatch({ type: 'skipDraft' }),
  });
}

function showReplace(incoming) {
  showScreen('replace', {
    held: state ? state.charms : [],
    incoming,
    onReplace: (outId, inId) => dispatch({ type: 'replaceCharm', outId, inId }),
    onSkip: () => dispatch({ type: 'skipDraft' }),
  });
}

/** Home. While a run is live it offers Continue first, so Home never hides a run. */
function showHome() {
  board.pulse(null);
  hud.toast(null);
  const live = state && !isTerminal(state);
  showScreen('home', {
    lifetimeSeeds: profile.lifetimeSeeds,
    dailyBest: profile.dailyBest,
    today: clock.todayKey(),
    resume: live ? {
      mode: state.mode,
      boardIndex: state.boardIndex,
      moves: Number.isFinite(state.moves) ? state.moves : null,
      seeds: state.seeds,
    } : null,
    onContinue: resumeRun,
    onSeason: () => startRun('season'),
    onDaily: () => startRun('daily'),
    onZen: () => startRun('zen'),
    onCharmBook: () => showCharmBook(showHome),
    onSettings: () => showSettings(showHome),
  });
}

function showSettings(onBack) {
  showScreen('settings', {
    settings,
    lifetimeSeeds: profile.lifetimeSeeds,
    unlockedPalettes: unlockedFor(profile.lifetimeSeeds).palettes,
    hapticsSupported: haptics.supported !== false,
    onBack,
    onReset: resetEverything,
  });
}

/** Charm Book; `scrollTo` (a charm id) brings that card into view, e.g. from a slot. */
function showCharmBook(onBack, scrollTo = null) {
  showScreen('charmBook', {
    unlockedCharmIds: unlockedFor(profile.lifetimeSeeds).charms,
    heldCharmIds: state && !isTerminal(state) ? state.charms : [],
    scrollTo,
    onBack,
  });
}

/** Recap card on return: board N of 8, charms, moves, score / target. */
function showRecap() {
  showScreen('recap', {
    boardIndex: state.boardIndex,
    charms: state.charms,
    moves: Number.isFinite(state.moves) ? state.moves : 0,
    score: state.score,
    target: Number.isFinite(state.target) ? state.target : 0,
    mode: state.mode,
    onContinue: resumeRun,
    onFresh: () => {
      abandonRun();
      showHome();
    },
  });
}

/** Pause sheet (zen copy in zen, generic copy otherwise). Mid-animation it opens at the next paint. */
function openPause() {
  if (busy) {
    afterPaint = openPause;
    return;
  }
  if (!state || isTerminal(state)) {
    showHome();
    return;
  }
  showScreen('zenPause', {
    mode: state.mode,
    // Zen never ends, so its pause sheet is where time is made visible.
    minutesToday: state.mode === 'zen' ? clock.minutesToday(profile) : null,
    onResume: resumeRun,
    // Back from settings / the book returns straight to the garden: one tap fewer.
    onSettings: () => showSettings(resumeRun),
    onCharmBook: () => showCharmBook(resumeRun),
    onHome: showHome,
  });
}

/** Close overlays and continue the live run from wherever it was. */
function resumeRun() {
  if (!state || isTerminal(state)) {
    showHome();
    return;
  }
  hideScreens();
  renderAll();
  maybeOnboard();
  if (state.phase === 'draft' && Array.isArray(state.draft)) showDraft(state.draft);
  else if (state.phase === 'replace' && state.pendingCharm) showReplace(state.pendingCharm);
  else if (state.phase === 'play' && !hasMove(state)) {
    // A board saved by an older build with nothing left to tap: reshuffle it.
    dispatch({ type: 'reshuffle' });
  }
}

// ---------------------------------------------------------------------------
// Run lifecycle
// ---------------------------------------------------------------------------

/** Seed for a new run: daily = local date; others = unique string. */
function seedFor(mode) {
  if (mode === 'daily') return clock.todayKey();
  return `${mode}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Leave a live run without finishing it. Its banked board seeds join the
 * profile ("seeds earned are kept"); it is not counted as a run and does not
 * touch Gentle soil. Unlock thresholds crossed here are announced on the
 * next run-end card (never mid-board).
 */
function abandonRun() {
  cancelChain();
  if (state && !isTerminal(state) && state.mode !== 'zen' && (state.seeds | 0) > 0) {
    const before = profile.lifetimeSeeds | 0;
    profile.lifetimeSeeds = before + (state.seeds | 0);
    profile.pendingUnlocks = [...(profile.pendingUnlocks || []), ...newlyUnlocked(before, profile.lifetimeSeeds)];
    saveProfile();
    applySettings();
  }
  state = null;
  remove(KEYS.run);
}

/**
 * Start a run. A live run is banked first (abandonRun) so starting over
 * never loses seeds. Gentle soil applies to Season only, so a Daily garden
 * stays identical for everyone.
 */
async function startRun(mode = 'season') {
  abandonRun(); // also cancels any chain still animating the old run
  const gentle = mode === 'season' && profile.consecutiveLosses >= 2;
  state = newRun({
    seed: seedFor(mode),
    mode,
    unlockedCharmIds: unlockedFor(profile.lifetimeSeeds).charms,
    gentle,
  });
  saveRun();
  hideScreens();
  renderAll();
  maybeOnboard();
  await animateBoardIn();
}

/** Seeds still needed for the next unlock tier, or null when everything is unlocked. */
function seedsToNextUnlock(lifetime) {
  const next = UNLOCKS.map((u) => u.seeds).filter((s) => s > lifetime).sort((a, b) => a - b)[0];
  return next == null ? null : next - lifetime;
}

/**
 * The run is over (Full Bloom or season ended): bank seeds into the
 * profile, update records and Gentle soil, clear the save, announce unlocks.
 */
function endRun(won, s) {
  const before = profile.lifetimeSeeds | 0;
  const seeds = s.seeds | 0;
  profile.lifetimeSeeds = before + seeds;
  profile.runs = (profile.runs | 0) + 1;
  if (won) profile.fullBlooms = (profile.fullBlooms | 0) + 1;

  if (s.mode === 'season') {
    profile.consecutiveLosses = won ? 0 : (profile.consecutiveLosses | 0) + 1;
    profile.bestSeason = Math.max(profile.bestSeason | 0, seeds);
  } else if (s.mode === 'daily') {
    const date = typeof s.seed === 'string' ? s.seed : clock.todayKey();
    const prev = profile.dailyBest;
    if (!prev || prev.date !== date || seeds > (prev.seeds | 0)) profile.dailyBest = { date, seeds };
  }

  const unlocks = [...(profile.pendingUnlocks || []), ...newlyUnlocked(before, profile.lifetimeSeeds)];
  profile.pendingUnlocks = [];
  saveProfile();
  remove(KEYS.run);
  applySettings(); // a palette unlock never changes the look, but keeps the guard honest

  showScreen('runEnd', {
    won,
    mode: s.mode,
    seeds,
    bestGroup: s.bestGroup,
    boardsCleared: won ? BOARDS_PER_RUN : s.boardIndex,
    // Why it ended, in one factual line: the board, its target, the score reached.
    boardIndex: s.boardIndex,
    target: Number.isFinite(s.target) ? s.target : null,
    score: s.score,
    unlocks,
    nextUnlockIn: unlocks.length ? null : seedsToNextUnlock(profile.lifetimeSeeds),
    minutesToday: clock.minutesToday(profile),
    gentleNext: s.mode === 'season' && !won && profile.consecutiveLosses >= 2,
    onReplant: () => startRun(s.mode),
    onHome: showHome,
  });
}

/** Settings → Reset everything (after the confirm sheet). */
function resetEverything() {
  cancelChain();
  remove(KEYS.run);
  remove(KEYS.profile);
  remove(KEYS.settings);
  state = null;
  profile = defaultProfile();
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, defaultSettings());
  applySettings();
  showHome();
}

// ---------------------------------------------------------------------------
// Service worker (offline shell). Guarded: https or localhost only.
// ---------------------------------------------------------------------------

/**
 * The worker lives at public/sw.js. A host that cannot send
 * `Service-Worker-Allowed` (GitHub Pages) gets a copy at the site root from
 * the deploy workflow; the dev server aliases /sw.js to the same file. Probe
 * for the root copy first so no registration is ever attempted that the
 * browser would reject (and log as a console error).
 */
async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!secure) return;
  const scope = new URL('./', document.baseURI).pathname;
  const rootCopy = new URL('sw.js', document.baseURI).href;
  const nested = new URL('public/sw.js', document.baseURI).href;
  try {
    const probe = await fetch(rootCopy, { method: 'HEAD', cache: 'no-store' });
    const type = (probe.headers.get('content-type') || '').toLowerCase();
    const isScript = type.includes('javascript') || type.includes('ecmascript');
    const url = probe.ok && isScript ? rootCopy : nested;
    await navigator.serviceWorker.register(url, { scope });
  } catch {
    /* offline support is a bonus, never a blocker */
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

applySettings();
clock.start();

menuBtn.addEventListener('click', () => {
  fx.tapUi();
  openPause();
});

// Charm slots open the Charm Book scrolled to that charm, so a charm's rule
// is always one tap away during a run (DESIGN.md: do not rely on memory).
// Mid-animation the request waits for the next paint instead of being dropped.
if (charmSlots) {
  charmSlots.addEventListener('click', (e) => {
    const slot = e.target.closest('.charm-slot');
    if (!slot || !state || isTerminal(state)) return;
    const id = slot.dataset.charm || null;
    const open = () => showCharmBook(resumeRun, id);
    fx.tapUi();
    if (busy) {
      afterPaint = open;
      return;
    }
    open();
  });
}

// Flush time and state when the tab is hidden or the page is being torn down.
const flush = () => {
  saveProfile();
  saveRun();
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});
window.addEventListener('pagehide', flush);

try {
  if (state && !isTerminal(state)) {
    renderAll();
    showRecap();
  } else {
    state = null;
    remove(KEYS.run);
    showHome();
  }
} catch (err) {
  // A save this build cannot render must never block the game on every launch.
  console.warn('[bloom] discarding unreadable run save', err);
  state = null;
  remove(KEYS.run);
  showHome();
}

if (document.readyState === 'complete') registerServiceWorker();
else window.addEventListener('load', registerServiceWorker, { once: true });

// e2e hook (docs/ARCHITECTURE.md): live state + step, only with ?test.
if (TEST_MODE) {
  window.__bloom = {
    get state() { return state; },
    get profile() { return profile; },
    get settings() { return settings; },
    get busy() { return busy; },
    step: (action) => dispatch(action),
    start: (mode) => startRun(mode),
    /** Resolves once every queued animation chain has finished. */
    idle: () => queue,
  };
}
