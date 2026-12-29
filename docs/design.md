# Bloom Run — design for a full garden campaign

This note records the research used for the rebuild and the design that follows from it. Bloom Run stays a phone-first flower puzzle: tap a connected group of matching blooms, they clear, tiles fall, new ones grow in. What changes is the shape of the game. A season of eight boards could be finished almost immediately. The campaign below is meant to last hours, with short levels and a long path.

## What the research said

Casual puzzle games hold players with three nested loops, not with a single long session. The core loop is one tap and one clear. The progression loop is a level, a star rating, and the next node on a map. The meta loop is worlds, cosmetics, and a reason to come back tomorrow. Sources: [GDevelop, casual game loops](https://gdevelop.io/blog/casual-game-loops); [Game Designers Hub, casual mobile design](https://game-designers.net/casual-mobile-game-design).

Difficulty that feels fair is a sawtooth inside each chapter, not a straight climb. Levels open easy, rise, spike once, then release so a session can end on a win. New blockers are taught alone, practised, and only later combined. A loss should be readable, the retry cheap, and the level solvable by a different choice. Sources: [CMZ Soft, fair puzzle difficulty](https://cmzsoft.com/en/insights/designing-fair-puzzle-difficulty-curves); [Andrey Pelipenko, match-3 win rate](https://kindex.lv/blog/match3-difficulty-winrate/); [King on Candy Crush levels, Mobilegamer](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/); [PocketGamer on the complexity staircase](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/).

One to three stars make the same level worth replaying. One star is the clear. Two and three ask for leftover moves or a cleaner score, so mastery is visible without locking the path. Source: [Foldit three-star study, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC5659622/); [Dash Dive level design](https://dash-dive.com/blog-level-design.html).

Onboarding works when the first level is a lesson the player performs. One mechanic, one hint, a first win in well under two minutes. Extra systems (daily challenge, collections) wait until the core loop is understood. Source: [Game Designers Hub](https://game-designers.net/casual-mobile-game-design).

Feedback has to arrive immediately and stay short. Particles, a rising chime, a light haptic, and a small screen shake make a clear feel physical. Shake and particles that linger past about 150–300 ms start to hide the board. Sources: [Eonevolve, game feel](https://learn.eonevolve.com/topics/game-design/game-feel-and-juice/); [CHI 2024, juicy feedback](https://dl.acm.org/doi/full/10.1145/3613904.3642656).

Daily challenges and unlocks give a short session a longer goal. For this game they stay optional, local, and free of streaks, ads, or purchases. The earlier Bloom Run brief already ruled those out, and the rebuild keeps that promise.

## Design chosen

**Identity.** Same garden, same tap-a-cluster rule, same warm copy. Flowers still carry a colour and a glyph so the board is readable without colour alone.

**Campaign.** Four worlds, nine levels each, 36 levels total.

| World | Levels | What it teaches |
|---|---|---|
| Meadow | 1–9 | Groups, score goals, collecting one flower, then weeds |
| Orchard | 10–18 | Frost, then stones, then the first combinations |
| Greenhouse | 19–27 | Tighter move counts and two goals at once |
| Moonlit Garden | 28–36 | Mixed blockers and the finale |

Each world follows open → build → soft spike → breather → gate. A new obstacle appears on its own level with a one-line lesson, shows up again before it is mixed, and is never introduced on a peak level.

**A level.** The board is 6×7. A level has a move limit and one or two goals: reach a score, collect N flowers of a kind, or clear weeds, frost, or stones. Meeting every goal wins, even if moves remain. Running out of moves with a goal unfinished loses the attempt.

**Stars.** One star for the win. Two and three stars for finishing with at least the level’s leftover-move marks. The map shows the best stars earned. Later levels ask for cleaner clears, so three-starring the garden is a second playthrough, not a requirement to advance.

**Lives and retries.** Five petals. A failed campaign attempt spends one. A petal returns every eight minutes, up to five. Daily Garden and Endless Beds do not spend petals, so an empty row never locks the whole game. Leaving a level unfinished does not spend a petal; the board is saved.

**Map and unlocks.** A vertical garden path. The next level opens when the previous one is cleared with at least one star. Stars unlock palettes, flower skins, and a small stock of garden tools (extra moves, shears, a shuffle). Tools are earned by play and never sold.

**Daily and endless.** After level 3, Daily Garden opens: one date-seeded board, best stars for today only, no streak. After level 6, Endless Beds opens: waves of clears, a rising weed line, and a local best score.

**Onboarding.** Level 1 places an obvious group, pulses it, and shows one line: tap a group of two or more matching flowers. The goal line appears after the first clear. How to play stays available from pause.

**Session.** A level is about one to three minutes. Thirty-six levels, retries, and star chasing are the hours. Pause, sound, and vibration live in settings. Progress is `localStorage` only.

**Feel.** Canvas board, 60 fps falls and pops, particles on clears, a short shake on blooms, synthesized pentatonic chimes (no sample files). Reduced motion turns off shake and particles. Touch is primary; mouse and keyboard work on desktop. Portrait phone first.

**Out of scope.** Accounts, cloud saves, ads, tracking, shops, notifications, timers on the puzzle itself.
