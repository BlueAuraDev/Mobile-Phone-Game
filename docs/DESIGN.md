# Bloom Run — earlier prototype design

The current campaign design is in [`design.md`](design.md). The notes below describe the earlier eight-board prototype.

A pocket roguelite puzzle for phones, designed from the research report in
`reports/ADHD friendly mobile game design.md`. Every rule below traces to a
principle in that report's design brief.

## One-line pitch

Tap clusters of matching flowers to clear them. Each run is eight short
boards; between boards you pick one of three charms that change how scoring
works. Charms stack into absurd multipliers. Runs last 10–15 minutes, every
tap is saved, and nothing is ever lost by stopping.

## Decisions (made, not open)

| Area | Decision | Why (report principle) |
|---|---|---|
| Platform | Web first, phone browser, portrait, one-handed, installable PWA, offline | Exit anywhere, instant resume, no store friction |
| Tech | Vanilla ES modules, DOM tiles + CSS transitions, WebAudio synth, no assets, no bundler | Zero build step, fast time-to-play, fully testable logic |
| Session shape | Atomic loop = one tap (<2 s). Board = ~1–2 min. Run = 8 boards, 10–15 min | Sub-2-min loop inside bounded run with natural end |
| Clock | No timers of any kind. Boards are limited by moves, never time | "Timers are kryptonite" |
| Failure | Missing a target ends the season. Seeds earned are kept. One tap replants. No "Game Over" wording | Cheap, legible, non-judgemental failure |
| Reward | Every tap scores visibly; every board awards seeds; every run unlocks something | Immediate, guaranteed, consumable-now reward |
| Novelty | 24 charms, drafted 3 at a time, recombine into synergies; daily seed | Novelty by recombination, three-option drafts |
| Monetisation | None. No ads, IAP, streaks, notifications, energy | The uninstall list |
| Difficulty | Targets rise per board; if a player fails two seasons in a row, next season's targets ease 10% (player-visible, "Gentle soil") | Adapt downward, transparently |
| Stopping cues | After each run: "Good place to stop" card with session time shown. Never nags during play | Honest stopping cues, time made visible |
| Accessibility | Each colour has a unique glyph; reduce-effects, haptics, sound, large-text toggles; all rules revisitable from the Charm Book | Colour-blind safe, sensory control, do not rely on memory |
| Onboarding | Zero text wall. Board 1 has a pulsing group and one line of copy that disappears on first tap. Charm draft explains itself on first visit in one sentence | Learn by doing, first win under a minute |
| Return | Reopening mid-run shows a recap card: board N of 8, charms held, moves left, target | Recap on return, externalised state |

## Core rules

### Board
- Grid: 6 columns × 7 rows = 42 tiles, portrait.
- 5 flower kinds (ids 0–4): Poppy (red, ●), Bluebell (blue, ▲), Buttercup (yellow, ■), Lavender (purple, ◆), Clover (green, ✚). A 6th kind, Wild (id 5, ✦, iridescent), matches any kind.
- Tap a tile belonging to a connected group (4-neighbour) of size ≥ 2 → the group is cleared, tiles above fall straight down, new tiles spawn at the top of each column.
- Tapping a singleton does nothing except a soft shake + tick sound. It does not cost a move.
- Each board grants 10 moves. A move is consumed by a successful clear.
- Board target: `target(n) = round(300 * 1.45^(n-1))` for board n = 1..8 → 300, 435, 631, 915, 1326, 1923, 2788, 4043 (before Gentle soil).
- Board score starts at 0 each board. When board score ≥ target the board is **won** immediately: remaining moves convert to seeds (5 seeds each, "Thrift" doubles this) and the charm draft opens.
- If moves reach 0 and score < target, the **season ends**.

### Scoring
Base for a clear of `k` tiles: `points = k * k * 10`. Then charm hooks apply (see Charms). Groups of 6+ are a **Bloom** (extra particle burst + chime + "Bloom!" label). Score pops appear at the tap point.

### Run
- 8 boards. Winning board 8 = **Full Bloom**: seeds bonus 200, confetti, run recorded.
- Season seeds = sum of board seeds + `floor(totalScore / 100)`.
- Seeds are the meta-currency. They are never spent on power. They unlock charms into the draft pool and cosmetic palettes.
- Charm slots: 5. Drafting a 6th asks you to replace one (or skip).

### Charms (24)
Each charm has `id`, `name`, `glyph`, `blurb` (≤ 60 chars, plain language), `rarity` (common/uncommon/rare), `unlockSeeds` (0 for the 12 starters), and hooks. Starters (unlockSeeds 0) are marked ★.

| id | name | effect | hook |
|---|---|---|---|
| sun ★ | Sunlight | Poppies score ×2 | scoreMult if group kind == 0 |
| rain ★ | Rainfall | Bluebells score ×2 | kind 1 |
| honey ★ | Honey | Buttercups score ×2 | kind 2 |
| dusk ★ | Dusk | Lavender scores ×2 | kind 3 |
| luck ★ | Four-leaf | Clover scores ×2 | kind 4 |
| hive ★ | Hive | +15 points per tile cleared | flat add k*15 |
| roots ★ | Deep Roots | Groups of 6+ refund the move | onClear: if k>=6 moves+1 |
| echo ★ | Echo | First clear of each board scores ×3 | boardMoveIndex==0 |
| thrift ★ | Thrift | Leftover moves give double seeds | seedsPerMove 10 |
| compost ★ | Compost | Tapping a lone tile turns it Wild (costs a move) | enables singleton tap |
| ladybird ★ | Ladybird | Your biggest group each board scores +50% | track max k per board |
| trellis ★ | Trellis | Clearing a whole column scores ×2 | group covers all 7 rows of a column |
| pollen | Pollen | Every 3rd clear plants a Wild somewhere | counter |
| moon | Harvest Moon | +25% score per charm you hold | mult 1 + 0.25*charmCount |
| bee | Bumblebee | Blooms (6+) spawn a Wild in the cleared area | onClear k>=6 |
| frost | Frost | Groups of exactly 2 score ×4 | k==2 |
| sprinkler | Sprinkler | +1 move at the start of every board | moves 11 |
| mulch | Mulch | Score carries over: 10% of leftover board score adds to next board | onBoardWin |
| rainbow | Rainbow | Wilds score as every colour: all colour-×2 charms apply | wild counts as all kinds |
| gust | Gust | After a clear, one random tile shuffles colour (chaos, free) | onClear |
| lantern | Lantern | Shows your best available group (hint) | UI hint on |
| seedbank | Seed Bank | +1 seed per 50 points scored | seeds |
| twin | Twin Bloom | Clearing two groups of the same size in a row scores ×2 | track last k |
| meadow | Meadow | Target this board −15% (gentler season) | targetMult 0.85 |

Rarity weights for the draft: common 60%, uncommon 30%, rare 10%. The draft never offers a charm you already hold. Draft seeds come from the run RNG so daily runs are identical for everyone.

### Unlocks (seeds are lifetime total, never spent)
- 0: 12 starter charms, palette "Meadow"
- 300: pollen, moon
- 700: bee, frost, palette "Dusk"
- 1200: sprinkler, mulch
- 1800: rainbow, gust, palette "Tidepool"
- 2500: lantern, seedbank
- 3500: twin, meadow, palette "Night Garden"
Unlocks are announced on the end-of-run card, one at a time, never mid-board.

### Modes
- **Season** (default): the run described above. Seeded randomly.
- **Daily**: same rules, seed = `YYYY-MM-DD` string. Shows your best for today only. No streak, no history of missed days, no reminder.
- **Zen Garden**: no targets, no move limit, no seeds. Tap forever. Soft ambient chords. For decompression.

### Return & recap
State is saved to localStorage after every tap and every menu action. On launch:
- If a run is in progress: recap card. "Welcome back · Board 4 of 8 · 3 charms · 6 moves left · 410 / 915". Buttons: Continue, Start fresh.
- Otherwise: home screen with Season / Daily / Zen and the Charm Book.
Settings and lifetime seeds persist separately from run state.

### Stopping cue
End-of-run card shows: seeds earned, best group, unlocks, "You played N min today". Buttons: Replant (new run), Home. Copy on loss: "Season ended" never "Game over", "You failed", "Try again?".

### Feedback (every tap)
- Clear: tiles pop (scale+fade 180 ms), tiles fall (transform transition 220 ms), score pop text at touch point, short synthesized chord whose pitch rises with k, haptic 10 ms (Bloom: 10-30-10 pattern).
- Invalid tap: tile shakes 2px for 150 ms, soft tick, no haptic.
- Board won: target bar fills gold, chime, haptic 20 ms.
- Reduce effects: disables particles, shake, screen flash; keeps colour change + score pop.

### Settings
Sound (on/off), Haptics (on/off), Reduce effects (on/off), Large text (on/off), Palette (unlocked ones). Also "Reset everything" with a confirm.

### Copy tone
Warm, short, zero guilt. Never mention days away, streaks, or missed sessions.

## Out of scope for the prototype
Accounts, cloud sync, leaderboards, notifications, ads, IAP, native wrappers.
