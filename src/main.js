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
 * lands whenever the board on screen matches the engine grid. During the
 * ~200 ms "clear" phase of a previous tap the board still shows the old grid,
 * so a tap made then is buffered and replayed (remapped through the pending
 * gravity moves) as soon as the new grid is painted. No tap is ever dropped
 * silently.
 *
 * Contracts: docs/ARCHITECTURE.md. Engine is pure; this file owns all time
 * (Date via the session clock), randomness for seeds, and the DOM wiring.
 */

import { newRun, step, hintIndex, hasMove, targetFor, BOARDS_PER_RUN } from './engine/run.js';
import { makeRng } from './engine/rng.js';
import { CHARMS, charmById } from './engine/charms.js';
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
  // Extras (additive): onboarding + first-draft explainer flags, and unlocks
  // earned by banking an abandoned run that still need announcing.
  onboarded: false,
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
});
const menuBtn = document.getElementById('menu-btn');
const charmSlots = document.getElementById('charms');

// ----- Input timing (see header) ------------------------------------------
/** True while the board on screen is behind the engine (a clear is animating). */
let busy = false;
/** Steps dispatched / steps whose final grid has been painted. */
let dispatchedNo = 0;
let paintedNo = 0;
/** A tap made while busy: replayed once the board catches up. */
let pendingTap = null;
/** Remap for the step whose clear phase is on screen: { cleared:Set, moves:Map(from→to) }. */
let inflight = null;
/** Serialises event handling so two quick steps never interleave animations. */
let queue = Promise.resolve();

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

/** Paint the whole board + HUD from the current state. */
function renderAll() {
  if (!state) return;
  board.render(state.grid);
  updateHud(state);
  refreshHint(state);
}

/** Drop every tile in from above (fresh board). */
function animateBoardIn(grid = state && state.grid) {
  if (!grid) return Promise.resolve();
  const spawned = grid.cells.map((_, i) => i);
  return board.animateFall({ moves: [], spawned });
}

/**
 * Onboarding: on board 1 of a player's first-ever run, pulse a tile of the
 * best group and show one line of copy. The copy vanishes on the first tap
 * of any kind (DESIGN.md); the pulse stays until the first successful clear
 * so a player whose first tap missed still has something to aim for.
 */
let onboardingCopyDismissed = false;

function maybeOnboard() {
  const show = !!state && state.phase === 'play' && state.boardIndex === 0 && !profile.onboarded;
  board.pulse(show ? hintIndex(state) : null);
  hud.toast(show && !onboardingCopyDismissed ? T.hud.onboardingTap : null);
}

function dismissOnboardingCopy() {
  onboardingCopyDismissed = true;
  hud.toast(null);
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
  busy = true;
  queue = queue
    .then(() => handleEvents(n, result.events, pointer, snapshot))
    .catch((err) => console.error('[bloom] event handling failed', err));
  return result;
}

/** Board tap from board.js (pointerdown). */
function onTap(index, pointer) {
  if (!state) return;
  if (!profile.onboarded) dismissOnboardingCopy();
  const p = pointer ? { x: pointer.x, y: pointer.y } : null;
  if (busy) {
    // Keep the first intent; a second tap within the clear phase is noise.
    if (!pendingTap) pendingTap = { index, pointer: p };
    return;
  }
  dispatch({ type: 'tap', index }, p);
}

/** The board now shows step `n`'s final grid: unlock input, replay a buffered tap. */
function painted(n) {
  paintedNo = Math.max(paintedNo, n);
  if (paintedNo !== dispatchedNo) return;
  busy = false;
  const remap = inflight;
  inflight = null;
  const tap = pendingTap;
  pendingTap = null;
  if (!tap || !state || state.phase !== 'play' || screens.currentName()) return;
  let index = tap.index;
  if (remap) {
    if (remap.cleared.has(index)) return; // tapped a tile that was popping
    if (remap.moves.has(index)) index = remap.moves.get(index);
  }
  dispatch({ type: 'tap', index }, tap.pointer);
}

async function handleEvents(n, events, pointer, s) {
  const runWon = events.some((e) => e.type === 'runWon');
  const clearEv = events.find((e) => e.type === 'clear');
  const fallEv = events.find((e) => e.type === 'fall');
  const reshuffleEv = events.find((e) => e.type === 'reshuffle');
  inflight = clearEv
    ? { cleared: new Set(clearEv.indices), moves: new Map((fallEv ? fallEv.moves : []).map((m) => [m.from, m.to])) }
    : null;
  // The last event that paints the step's final grid.
  let lastPaint = -1;
  events.forEach((e, i) => { if (e.type === 'fall' || e.type === 'reshuffle' || e.type === 'boardStart') lastPaint = i; });
  let paintedHere = false;
  const flags = {
    runWon,
    reshuffleEv,
    paint: (i) => { if (i === lastPaint) { paintedHere = true; painted(n); } },
  };
  try {
    for (let i = 0; i < events.length; i++) await handleEvent(events[i], i, pointer, s, flags);
  } finally {
    // Sync the final look with this step's state (later steps paint their own).
    if (s && s.grid && !isTerminal(s)) {
      board.render(s.grid);
      refreshHint(s);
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
      endOnboarding();
      const at = pointer || board.tileCenter(ev.at);
      if (s.mode === 'zen') {
        // Zen keeps the visuals but swaps the chord for a slow ambient pad.
        fx.scorePop(at.x, at.y, `+${ev.points}`, ev.bloom);
        fx.burst(at.x, at.y, ev.kind, ev.bloom ? 26 : 8 + ev.k * 2);
        fx.sound('zenChord', ev.k);
        fx.haptic(ev.bloom ? 'bloom' : 'tap');
      } else {
        fx.clear(ev, at.x, at.y);
      }
      await board.animateClear(ev.indices, ev.at);
      break;
    }

    case 'fall': {
      // If the board was reshuffled in this same step, show the pre-shuffle
      // grid falling first; the reshuffle event then swaps it out.
      const grid = flags.reshuffleEv ? { ...s.grid, cells: flags.reshuffleEv.from } : s.grid;
      board.render(grid);
      flags.paint(i);
      await board.animateFall(ev);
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
      flags.paint(i);
      hud.toast(T.hud.reshuffled, 2400);
      fx.sound('tapUi');
      await animateBoardIn(s.grid);
      break;
    }

    case 'boardWon': {
      hud.flashWon();
      fx.boardWon();
      // On the final board the Full Bloom card follows at once; skip the
      // intermediate card so the player is not asked to tap through twice.
      if (!flags.runWon) await showBoardWon(ev);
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
      screens.hide();
      renderAll();
      flags.paint(i);
      await animateBoardIn();
      break;
    }

    case 'runWon': {
      fx.runWon();
      endRun(true, s);
      break;
    }

    case 'runEnded': {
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

/** Board-won card; resolves when the player taps it away. */
function showBoardWon(ev) {
  return new Promise((resolve) => {
    screens.show('boardWon', {
      boardIndex: ev.boardIndex,
      seedsEarned: ev.seedsEarned,
      leftoverMoves: ev.leftoverMoves,
      fullBloom: ev.boardIndex >= BOARDS_PER_RUN - 1,
      onDismiss: resolve,
    });
  });
}

/** The first draft explains itself in one sentence; it counts as seen once resolved. */
function markDraftSeen() {
  if (!profile.draftSeen) {
    profile.draftSeen = true;
    saveProfile();
  }
}

function showDraft(options) {
  screens.show('draft', {
    options,
    firstVisit: !profile.draftSeen,
    onPick: (id) => { markDraftSeen(); dispatch({ type: 'pickCharm', id }); },
    onSkip: () => { markDraftSeen(); dispatch({ type: 'skipDraft' }); },
  });
}

function showReplace(incoming) {
  screens.show('replace', {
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
  screens.show('home', {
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
  screens.show('settings', {
    settings,
    lifetimeSeeds: profile.lifetimeSeeds,
    unlockedPalettes: unlockedFor(profile.lifetimeSeeds).palettes,
    onBack,
    onReset: resetEverything,
  });
}

function showCharmBook(onBack) {
  screens.show('charmBook', {
    unlockedCharmIds: unlockedFor(profile.lifetimeSeeds).charms,
    heldCharmIds: state && !isTerminal(state) ? state.charms : [],
    onBack,
  });
}

/** Recap card on return: board N of 8, charms, moves, score / target. */
function showRecap() {
  screens.show('recap', {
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

/** Pause sheet (zen copy in zen, generic copy otherwise). */
function openPause() {
  if (busy) return;
  if (!state || isTerminal(state)) {
    showHome();
    return;
  }
  screens.show('zenPause', {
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
  screens.hide();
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
  if (busy) return;
  abandonRun();
  const gentle = mode === 'season' && profile.consecutiveLosses >= 2;
  state = newRun({
    seed: seedFor(mode),
    mode,
    unlockedCharmIds: unlockedFor(profile.lifetimeSeeds).charms,
    gentle,
  });
  saveRun();
  screens.hide();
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

  screens.show('runEnd', {
    won,
    mode: s.mode,
    seeds,
    bestGroup: s.bestGroup,
    boardsCleared: won ? BOARDS_PER_RUN : s.boardIndex,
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

// Charm slots open the Charm Book (held charms listed first), so a charm's
// rule is always one tap away during a run (DESIGN.md: do not rely on memory).
if (charmSlots) {
  charmSlots.addEventListener('click', (e) => {
    if (!e.target.closest('.charm-slot') || busy || !state || isTerminal(state)) return;
    fx.tapUi();
    showCharmBook(resumeRun);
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
  };
}
