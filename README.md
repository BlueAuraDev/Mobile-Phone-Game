# Bloom Run

A pocket roguelite puzzle for phones. Tap a cluster of two or more matching
flowers and it clears; the tiles above drop and new ones bloom at the top.
Every tap scores on the spot, and the pitch of the chime rises with the size of
the group. A run is eight short boards, each limited by moves (never by time).
Between boards you draft one of three **charms** that bend the scoring rules,
and charms stack into gloriously silly multipliers. A whole run takes 10–15
minutes, and the game saves after every single tap, so you can put your phone
down mid-board and pick up exactly where you were.

There are no timers, no ads, no energy, no streaks, no notifications and
nothing to buy. Missing a target ends the season, you keep every seed you
earned, and one tap replants. Leaving a run early (Home, or *Start fresh* on
the recap card) banks its seeds too, and while a run is live the Home screen
always offers *Continue* first. If a board ever runs out of matching groups
the garden quietly rearranges its tiles (a `reshuffle` event the board
animates), so Zen can be tapped forever and a Season board can always be won
or lost. Seeds only ever unlock new charms for the draft
pool and cosmetic palettes; they are never spent on power. Alongside the
default **Season** there is a **Daily** (same seed for everyone, best-of-today
only) and **Zen Garden** (no targets, no move limit, soft ambient chords).

> **iOS Safari note.** Progress lives in `localStorage`. Safari (not the
> Home-Screen install) can clear script-written storage after seven days without
> a visit, and the Home-Screen copy keeps its own separate save. Adding Bloom Run
> to the Home Screen keeps your garden safe.

## ADHD-friendly by design

Bloom Run was designed from the research in
[`reports/ADHD friendly mobile game design.md`](reports/ADHD%20friendly%20mobile%20game%20design.md)
(with sources in [`research_notes/`](research_notes/)). Every rule in
[`docs/DESIGN.md`](docs/DESIGN.md) traces back to a principle in that report:

- **Sub-2-second atomic loop inside a bounded run.** One tap is the unit of
  play; a board is a minute or two; a run has a natural end.
- **No timers of any kind.** Boards are limited by moves, never by the clock.
- **Immediate, guaranteed, legible reward.** Every tap scores visibly with a
  score pop, a chime and a short haptic (a tap that lands while the previous
  clear is still animating is queued, never dropped); every board awards
  seeds (5 flat, plus 5 per leftover move, plus Seed Bank); the run-end card
  announces unlocks or shows how many seeds the next one needs.
- **Cheap, non-judgemental failure.** "Season ended", never "Game over". Seeds
  are kept. Two lost seasons in a row ease the next one by 10% ("Gentle soil"),
  and the game tells you so.
- **Novelty by recombination.** 24 charms drafted three at a time, plus a
  daily seed, instead of a content treadmill.
- **Externalised state.** Reopening mid-run shows a recap card (board N of 8,
  charms held, moves left, target) so nothing has to be remembered.
- **Honest stopping cues.** The end-of-run card shows how many minutes you
  played today. The game never nags during play.
- **Sensory control and accessibility.** Each colour has a unique glyph;
  sound, haptics, reduce-effects and large-text toggles (the OS
  `prefers-reduced-motion` setting is honoured too); rules are always
  revisitable from the Charm Book, which is one tap away during a run from
  the pause sheet or any held charm's slot.
- **The uninstall list.** No ads, IAP, streaks, notifications or energy.

## Running it

Requires Node 22+. There are no npm dependencies.

```sh
npm start          # dev server on http://localhost:4173/index.html  (PORT=... to change)
npm test           # unit tests: node --test tests/unit (tests/unit/index.js imports every suite)
npm run test:e2e   # Playwright smoke test on a 390×844 phone viewport → tests/e2e/out/*.png
npm run icons      # re-render public/icons/*.png from public/icon.svg
```

The game is plain ES modules, so any static server works, but it **must** be
served over `http(s)://` rather than opened from `file://` (modules and the
service worker both need it). The bundled server (`tools/serve.mjs`) sends the
right MIME types, disables caching in development, and sets
`Service-Worker-Allowed: /` so the worker in `public/sw.js` can control the
whole app, and also serves `public/sw.js` at `/sw.js` (the same alias the
Pages workflow creates by copying the file), so the app can register the
root copy first and never attempts a registration the browser would reject.
It listens on all interfaces, so you can open
`http://<your-computer's-ip>:4173/` on a phone on the same Wi-Fi.

The e2e test needs Playwright's Chromium available to `require('playwright')`
(it is preinstalled in the project's development environment; otherwise
`npm i -g playwright && npx playwright install chromium`). It launches the dev
server itself, fails on any console error, and always shuts the server down.

## Installing as a PWA

Bloom Run is an installable, offline-capable web app.

- **Android / Chrome:** open the game, then use *Add to Home screen* from the
  browser menu (or the install prompt). It launches full-screen in portrait.
- **iPhone / Safari:** open the game, tap *Share* → *Add to Home Screen*.
- **Desktop Chrome / Edge:** click the install icon in the address bar.

After the first visit the service worker caches the whole app shell
(`index.html`, every module under `src/`, styles, manifest and icons) so it
opens with no connection. Your progress lives in `localStorage` on the device;
there are no accounts and nothing leaves your phone.

Deployment: pushing to the default branch runs
[`.github/workflows/pages.yml`](.github/workflows/pages.yml), which publishes
the repository root to GitHub Pages (enable *Settings → Pages → Source: GitHub
Actions* once). The manifest uses relative URLs (`start_url: ../index.html`,
`scope: ../` relative to `public/`) so the same files work locally and under a
repository sub-path such as `https://<user>.github.io/<repo>/`. GitHub Pages
cannot send the `Service-Worker-Allowed` header, so the workflow also copies
`public/sw.js` to the site root; the worker resolves every URL against its
registration scope, so it works from either location. The app probes for the
root copy (`HEAD sw.js`) and falls back to `public/sw.js` only when it is
absent.

## Behaviour notes

- **Charms.** Ladybird gives +50% only when a clear beats the board's biggest
  group so far (the first clear always counts; a tie does not). Seed Bank
  pays +1 seed per 50 points on every board including the one a season ends
  on, and never counts points carried in by Mulch twice.
- **Saves.** A saved run is validated and repaired on load (missing `charms`
  or counters are defaulted; a save with an unreadable `rng` is discarded and
  Home is shown). A board saved with no legal move is reshuffled on Continue.
- **Input.** Taps are never silently dropped: a tap during the ~200 ms clear
  animation is buffered and replayed against the tile the player saw.
- **Charm examples.** The example line on each draft / Charm Book card is
  computed from the charm's hooks, and the Thrift example quotes the same
  total the board-cleared card shows (flat 5 + 3 spare moves: "20 → 35
  seeds"), via `boardClearSeeds()` from `src/engine/run.js`.
- **Layout.** The coach / hint pill above the board always has its own row
  (it never covers the top tiles, even on a 568 px tall screen or with large
  text), score pops are cleared the moment a card opens so they never ghost
  over its text, and below 360 px wide the charm slots shrink to 40 px so the
  HUD and menu button stay fully on screen.

## Folder layout

```
index.html                   single page; loads src/main.js as a module
public/
  manifest.webmanifest       PWA manifest (relative URLs, dark theme)
  sw.js                      versioned cache-first app shell + network-first navigation
  icon.svg                   source icon; icons/icon-192.png, icon-512.png rendered from it
src/
  main.js                    controller: boot, save/restore, wires engine ↔ UI
  engine/                    pure, deterministic game logic (no DOM, Date or Math.random)
    rng.js grid.js charms.js run.js unlocks.js
  ui/                        DOM layer
    board.js screens.js fx.js i18n.js
  platform/                  browser APIs behind tiny, injectable modules
    storage.js audio.js haptics.js time.js
styles/                      base.css board.css screens.css palettes.css
tools/
  serve.mjs                  zero-dependency static dev server (port 4173)
  make-icons.mjs             renders icon.svg → PNG with Playwright
tests/
  unit/*.test.mjs            node:test suites for engine and platform modules
  unit/index.js              imports every suite so `node --test tests/unit` works on Node 22
  e2e/smoke.mjs              Playwright smoke test; screenshots in tests/e2e/out/
docs/                        DESIGN.md (rules), ARCHITECTURE.md (module contracts)
reports/, research_notes/    the research the design is built on
.github/workflows/pages.yml  GitHub Pages deployment
```

## License

MIT.
