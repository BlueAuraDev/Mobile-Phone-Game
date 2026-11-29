# First-run clarity pass (player feedback round 1)

Player feedback after the first real phone session: "I don't know what the
charms are or what I'm doing. I tap a few sets and it stops."

Diagnosis: the goal (fill the bar before moves run out) is never stated; the
board-cleared card and the charm draft appear with no explanation, so the
transition reads as "the game stopped". Charms are invisible in play because
score pops never say which charm fired.

## Changes (all must keep the DESIGN.md rules: no timers, no guilt copy)

### 1. Guided first board (learn by doing, three beats)
Only on a player's first-ever Season or Daily run (profile.runs === 0), a
sequence of short coach lines shown in the existing toast area, each ≤ 9 words,
each with a pointing cue:
- Beat 1 (before first tap): "Tap any group of 2+ matching flowers" + pulse the
  best group (already exists).
- Beat 2 (after first clear): "Fill the bar before your moves run out" + the
  target bar and the moves label pulse once (CSS highlight 1.2 s).
- Beat 3 (when the bar fills / boardWon): handled by the new board-cleared card
  (see 3).
Coach lines never block input. Returning players never see them. The Charm
Book "How to play" gets the same three sentences plus one about charms.

### 2. HUD legibility
- Moves label reads "10 moves left" (not "10 moves"), turns accent colour at ≤ 3.
- The progress bar gets a small caption "Target" on the left and the score
  stays "410 / 915" on the right. Bar fill animates and flashes gold on win.
- A new tiny "Board 1 of 8" stays as is.

### 3. Board-cleared card (replaces auto-dismiss-on-tap)
Shown for every board win, with an explicit primary button:
- Title: "Board {n} cleared!"  Line: "+{seeds} seeds · {leftover} moves spare"
- First time only: one extra line "Next, pick a charm. Charms boost your score
  for the rest of the run."
- Primary button: "Pick a charm" (or "Next board" when no draft is available).
No tap-anywhere dismissal.

### 4. Charm draft that explains itself
- Header stays "Pick a charm". Sub-line (always, not just first visit): "Charms
  change how you score. One pick, kept for the whole run."
- Each card shows: glyph, name, rarity, blurb, and an **example line** in small
  text computed from the charm, e.g. Sunlight → "A group of 4 poppies: 160 → 320".
  Colour charms render the flower tile glyph in its palette colour inline
  (e.g. a small red ● before "Poppies").
- A "What are charms?" link under the header opens a 4-line explainer sheet:
  what they are, that they stack, that you hold up to 5, that the Charm Book
  lists them all.
- "Skip for now" stays.

### 5. Charms felt in play
- Score pops show the breakdown when any charm applied: "+320  Sunlight ×2"
  (second line, smaller). Multiple charms: list up to two names then "+1".
- The charm slot whose charm fired does a 300 ms bump animation.

### 6. Legible season end
- Loss card keeps "Season ended" but adds one factual line: "Out of moves on
  board {n}. The target was {target}; you reached {score}." and the existing
  "Every seed you gathered is yours to keep."
- Add "Gentle soil is on for your next run" when it will be.

### 7. Robustness checks for iPhone Safari (verify in code, can't run WebKit here)
- No reliance on `:has()` for anything functional; keep the cosmetic use but it
  must degrade safely.
- `color-mix()` fallbacks for iOS < 16.2 (provide a plain rgba fallback line
  before every color-mix declaration).
- `inert` fallback: if `'inert' in HTMLElement.prototype` is false, use
  pointer-events: none + aria-hidden instead.
- Pointer handling: pointerdown must not double-fire with the synthetic click;
  `touch-action: manipulation` on tiles and buttons; no 300 ms delay.
- The board must never lock: after every animation chain, a watchdog re-renders
  from state (requestAnimationFrame after max 600 ms) so a dropped
  transitionend can't freeze input.
- AudioContext resume on first touch; errors swallowed.
