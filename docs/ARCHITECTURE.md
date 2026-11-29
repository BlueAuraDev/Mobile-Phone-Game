# Bloom Run — Architecture & Module Contracts

Vanilla ES modules, no bundler, no runtime dependencies. Serve the repo root
statically (`npm start` → `npx serve`-free tiny Node static server in
`tools/serve.mjs`). Unit tests: `node --test tests/unit`. E2E: Playwright
script in `tests/e2e/smoke.mjs` using the pre-installed Chromium.

All engine code is pure and deterministic: no DOM, no Date, no Math.random.
The UI layer owns the DOM. The platform layer owns browser APIs (storage,
audio, vibration, service worker).

```
index.html                 single page, loads src/main.js as module
public/manifest.webmanifest
public/sw.js               offline cache of all files (cache-first, versioned)
public/icons/icon-192.png, icon-512.png (generated SVG→PNG at build; SVG source icon.svg)
src/main.js                boot: load save, build UI, wire controller
src/engine/rng.js
src/engine/grid.js
src/engine/charms.js
src/engine/run.js
src/engine/unlocks.js
src/ui/board.js            DOM grid, animations, pointer handling
src/ui/screens.js          home, recap, draft, end-of-run, settings, charm book
src/ui/fx.js               particles, score pops, haptic/sound triggering
src/ui/i18n.js             all player-facing copy in one object (en)
src/platform/storage.js
src/platform/audio.js
src/platform/haptics.js
src/platform/time.js       session minutes tracking (wraps Date; injectable)
styles/base.css, styles/board.css, styles/screens.css, styles/palettes.css
tools/serve.mjs            static dev server (port 4173)
tools/make-icons.mjs       writes PNG icons from icon.svg using Playwright
tests/unit/*.test.mjs      node:test
tests/e2e/smoke.mjs        Playwright: phone viewport, plays a board, screenshots
```

## Engine contracts

### `src/engine/rng.js`
```js
export function makeRng(seed)            // seed: string|number → rng object
// rng.next() → float in [0,1)
// rng.int(n) → integer in [0,n)
// rng.pick(array) → element
// rng.shuffle(array) → new shuffled array
// rng.state() → serialisable object; makeRng.from(state) restores
export function hashString(str)          // deterministic 32-bit int from string (for daily seeds)
```
Implementation: mulberry32 (or sfc32) seeded via hashString for strings.

### `src/engine/grid.js`
Grid is `{ cols: 6, rows: 7, cells: Int8Array|number[] }` with index
`i = row * cols + col`, row 0 = top. Kind ids 0–4 flowers, 5 = WILD, -1 = empty.
```js
export const COLS = 6, ROWS = 7, KINDS = 5, WILD = 5, EMPTY = -1
export function makeGrid(rng)                      // full random grid of kinds 0–4, no wilds
export function idx(row, col) / rowOf(i) / colOf(i)
export function groupAt(grid, i)                   // array of indices in the connected same-kind group containing i (wild matches any; a group of only wilds matches each other). [] if cell empty
export function allGroups(grid)                    // array of groups (each length ≥ 1), covering every non-empty cell
export function bestGroup(grid)                    // largest group with length ≥ 2, or null
export function clearCells(grid, indices)          // returns new grid with those cells EMPTY (pure)
export function collapse(grid, rng, spawnKind)     // gravity: cells fall down per column; empties at top are refilled via spawnKind(rng) (default → rng.int(KINDS)). Returns { grid, moves: [{from, to}], spawned: [indices] }
export function setCell(grid, i, kind)             // pure copy
export function isFullColumn(grid, group)          // true if group contains every row of some column
```
Wild matching rule: two cells are connected if either is WILD or kinds are equal. `groupAt` on a WILD cell flood-fills across all kinds it touches — to keep this sane, a WILD joins the group of the tapped non-wild kind; tapping a WILD directly picks the neighbouring kind that yields the largest group (ties → lowest kind id).

### `src/engine/charms.js`
```js
export const CHARMS = [ { id, name, glyph, blurb, rarity: 'common'|'uncommon'|'rare', unlockSeeds, hooks: {...} }, ... ]  // 24 entries exactly as docs/DESIGN.md
export function charmById(id)
export function draftOptions(rng, heldIds, unlockedIds, count = 3)   // weighted by rarity, excludes held, only unlocked; if fewer than count available returns what exists
```
Hooks (all optional, all pure, receive and return plain data):
```js
hooks.scoreMods(ctx)          // ctx = { k, kind (dominant kind of group, or WILD), kindsInGroup:Set, isFullColumn, boardMoveIndex, lastK, maxKThisBoard, charmCount } → { mult?: number, add?: number }
hooks.onClear(ctx, state)     // → partial state patch: { movesDelta?, plantWild?: true, shuffleOne?: true, spawnWildInCleared?: true }
hooks.boardStart(state)       // → { movesDelta?, targetMult? }
hooks.boardWin(state)         // → { carryScore?, seedsPerMove? }
hooks.allowSingleton          // boolean (Compost)
hooks.hint                    // boolean (Lantern)
hooks.wildIsAllKinds          // boolean (Rainbow)
hooks.seedsPer50              // number (Seed Bank)
```
`export function applyScore(baseCtx, heldCharms)` → `{ points, breakdown: [{charmId, label, mult|add}] }`. Order: all `add` first, then all `mult` multiplied together: `points = round((k*k*10 + sum(add)) * product(mult))`.

### `src/engine/run.js`
Single reducer-style state machine. Pure. UI calls `step` and renders the returned state + events.
```js
export const BOARDS_PER_RUN = 8, MOVES_PER_BOARD = 10, SLOTS = 5
export function targetFor(boardIndex /*0-based*/, gentle=false, targetMult=1)   // round(300*1.45^n) * (gentle?0.9:1) * targetMult
export function newRun({ seed, mode: 'season'|'daily'|'zen', unlockedCharmIds, gentle })
// → state:
// { mode, seed, rng: rngState, boardIndex, grid, moves, score, target, totalScore, seeds,
//   charms: [ids], draft: null | [ids], phase: 'play'|'draft'|'replace'|'won'|'ended',
//   boardMoveIndex, lastK, maxKThisBoard, pollenCounter, carryScore, bestGroup, stats:{clears, blooms} }
export function step(state, action)   // → { state, events: [...] }
// actions:
//  { type:'tap', index }
//  { type:'pickCharm', id } | { type:'skipDraft' } | { type:'replaceCharm', outId, inId }
//  { type:'nextBoard' }        (after 'won' card acknowledged; also auto when draft resolves)
// events (UI consumes for animation/sound):
//  { type:'invalid', index }
//  { type:'clear', indices, points, breakdown, k, kind, bloom:boolean, at:index }
//  { type:'fall', moves:[{from,to}], spawned:[i] }
//  { type:'wild', index }          (a wild was planted)
//  { type:'shuffle', index, kind }
//  { type:'boardWon', boardIndex, seedsEarned, leftoverMoves }
//  { type:'draft', options:[ids] }
//  { type:'replace', incoming:id }
//  { type:'boardStart', boardIndex, target, moves }
//  { type:'runWon', seeds }  { type:'runEnded', seeds }
export function hintIndex(state)      // index of a tile in the best group or null (used by Lantern + onboarding)
```
Zen mode: `moves = Infinity`, `target = Infinity`, phase never leaves 'play', no seeds, no draft. `step` must never throw on a stale/invalid action; it returns state unchanged with an `invalid` event.

### `src/engine/unlocks.js`
```js
export const UNLOCKS = [ { seeds: 0, charms:[...12], palettes:['meadow'] }, { seeds:300, charms:['pollen','moon'] }, ... ]  // per DESIGN.md
export function unlockedFor(lifetimeSeeds)   // → { charms:[ids], palettes:[ids] }
export function newlyUnlocked(before, after) // → array of { type:'charm'|'palette', id } crossing thresholds
```

## Platform contracts

### `src/platform/storage.js`
```js
export const KEYS = { run:'bloomrun.run.v1', profile:'bloomrun.profile.v1', settings:'bloomrun.settings.v1' }
export function load(key, fallback) / save(key, value) / remove(key)   // JSON, try/catch, never throws
// profile: { lifetimeSeeds, runs, fullBlooms, bestSeason, dailyBest: { date, seeds }, consecutiveLosses, playedMsByDay: { 'YYYY-MM-DD': ms } }
// settings: { sound:true, haptics:true, reduceEffects:false, largeText:false, palette:'meadow' }
```
### `src/platform/audio.js`
`export function makeAudio()` → `{ enabled, setEnabled(b), clear(k), bloom(), invalid(), boardWon(), runWon(), runEnded(), tapUi(), zenChord(k) }`. WebAudio synthesised, lazy AudioContext created on first user gesture, all calls safe when disabled/unsupported.
### `src/platform/haptics.js`
`export function makeHaptics()` → `{ enabled, setEnabled(b), tap(), bloom(), win() }` using `navigator.vibrate` guarded.
### `src/platform/time.js`
`export function makeSessionClock(now = () => Date.now())` → `{ start(), stop(), minutesToday(profile), tick(profile) }` accumulates played ms per local day into `profile.playedMsByDay`, pauses on `visibilitychange` hidden.

## UI contracts

### `src/ui/board.js`
`export function mountBoard(root, { onTap })` → `{ render(grid, opts), animateClear(indices, at), animateFall(fallEvent), shake(index), pulse(index|null), setHint(index|null), setReduceEffects(b) }`. Tiles are `<button class="tile kind-N" data-i>` with an inner glyph span. Uses `pointerdown` for instant response; ignores multi-touch. Board container must fit the viewport width minus 16 px gutters, square-ish tiles, portrait only.

### `src/ui/screens.js`
`export function mountScreens(root, deps)` → `{ show(name, props), hide() }` for `home | recap | draft | replace | boardWon | runEnd | settings | charmBook | zenPause`. All copy from `i18n.js`. Buttons ≥ 44 px, thumb-zone bottom placement. Settings mutate `settings` via `deps.onSettings(patch)`.

### `src/ui/fx.js`
`export function makeFx(layer, { audio, haptics, settings })` → `{ scorePop(x, y, text, big), burst(x, y, kind, count), flash() }`, all no-ops when `settings.reduceEffects` except `scorePop`.

### `src/main.js` controller
Boot: load settings/profile/run → apply palette + large-text classes → register sw → if run exists & phase not ended: show recap; else home. Wires `step` results to board/fx/screens. Saves after every `step`. Handles `visibilitychange` for the session clock. Exposes `window.__bloom = { state, step }` **only** when `location.search` includes `?test` (for e2e).

## Quality bar
- `node --test tests/unit` passes; cover rng determinism, group finding incl. wilds, collapse gravity/spawn, scoring order and each charm hook, run flow (win, lose, draft, replace, zen never ends), unlock thresholds, storage fallbacks.
- `node tests/e2e/smoke.mjs` launches the dev server, opens on a 390×844 viewport, verifies home → season → a valid tap scores → reload mid-run shows recap → settings toggles apply; saves screenshots to `tests/e2e/out/`.
- No console errors. Works with JS modules over `file://`? No — document that a static server is required (sw needs http). GitHub Pages workflow deploys the root.
