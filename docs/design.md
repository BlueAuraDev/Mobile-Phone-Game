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

## Visual research

The first campaign look used one dark green field for every screen. That reads as a utility app. The games below feel inviting on a phone because the board is the brightest thing on screen, the map is a place rather than a list, and a win is staged as a small celebration.

**Royal Match** uses saturated royal red, blue, and gold, with rounded glossy chrome and a board dark enough that effects stay bright. Pieces stay readable because each one has a clear silhouette plus a highlight and a shadow. Goals, the character, and the move count sit in separate top cards. Sources: [Gamelooks, Royal Match](https://gamelooks.dev/games/royal-match); [Habr, match-3 effects](https://habr.com/ru/articles/715286/). Palette notes from the store art include `#7d2c25`, `#1f538a`, `#ebac1b`.

**Gardenscapes** keeps a cheerful daylight garden: flower reds, yellows, and violets on a quiet grass or pale board. The board background stays light and muted so fruit and blockers remain legible, while the world around it is dense and illustrated. Night is a lighting change on the same pieces, not a new ruleset. Sources: [Gamelooks, Gardenscapes](https://gamelooks.dev/games/gardenscapes); Playrix icon palette on [Dribbble](https://dribbble.com/shots/5024975-Gardenscapes-icons) (`#18A9A2`, `#E8A91C`, `#CA4A0D`, `#E4E4D8`).

**Homescapes** is a warm cartoon interior: soft shading, no hard outlines, glossy household pieces on pale squares inside a gold rim. The room behind the board is blurred so the puzzle stays sharp. Source: [StyleDex, Homescapes](https://www.styledex.games/game/homescapes); [Gamelooks, Homescapes Cafe](https://gamelooks.dev/games/homescapes-cafe-makeover).

**Candy Crush Saga** puts glossy, saturated candies on a softer pastel ground so the interactive pieces pop. The saga map is a scrolling illustrated path through themed episodes, with pins for levels and a different landscape per episode. Completed areas look brighter than locked ones. Sources: [King patent on the saga map](https://patents.google.com/patent/US20140080560A1/en); [App Store story on the candy look](https://apps.apple.com/ca/iphone/story/id1462263204); [Candy Crush map art notes](https://kleeam.artstation.com/projects/L3lDBv).

**Two Dots** is flat, calm, and illustrated. Worlds change palette and scenery, while the dots stay simple and colour-distinct. The adventure map is a sequence of places, not a spreadsheet of levels. Source: [Two Dots interview](https://changetheformulamagazine.wordpress.com/2016/08/14/two-dots-interview/).

**Monument Valley** feels premium because the palette is narrow and intentional: soft pastels, warm earth against cool stone, fog for depth, and almost no chrome. It was described as a painting you can touch. Sources: [Monument Valley visual breakdown](https://jachonoursproj.wordpress.com/2015/10/03/breaking-down-monument-valleys-visual-style/); [The Ringer, ten years later](https://www.theringer.com/2024/04/03/video-games/monument-valley-10-year-anniversary-ustwo-mobile-gaming-apple-ios).

**Alto's Odyssey** uses bold colour, muted parallax backgrounds, and weather and light that change the mood without adding clutter. Signal over noise. Sources: [Dice, making Alto's Odyssey](https://www.dice.com/career-advice/altos-odyssey-winning-mobile-game); [Alto's Odyssey press kit](https://altosodyssey.com/press/).

**Flow**, and later thatgamecompany's mobile game Sky, treat light as the subject. Deep blues and bioluminescent accents in Flow, and time-of-day colour in Sky, make a small screen feel like a place. Sky won a 2020 Webby for visual design. Sources: [Apple, Behind the Design: Sky](https://developer.apple.com/news/?id=zm47it7t); [Webby, Sky visual design](https://winners.webbyawards.com/2020/apps-software-immersive/app-features/best-visual-design-aesthetic/121572/sky-children-of-the-light).

What carries over to Bloom Run:

- The board sits on a quiet tray. Flowers are brighter than the tray, and each kind has a colour and a glyph.
- One highlight and one soft shadow are enough to make a tile feel touchable.
- The map is a winding garden path with pins, not a stack of rows.
- A win dims the board and brings up stars, then the next step.
- Motion is short: sway at rest, a pop on the match, petals, then a cascade that settles.
- Type is rounded or storybook, large, and sparse.

## Midnight Candy, the chosen default

Nikki chose a direction close to Jewel Night, then wrote her own brief. **Midnight Candy** is the default. Sunny Cottage, Watercolour, and Jewel Night stay in Settings.

- Background: calm midnight blue `#0b1228`, so the pieces do the visual work.
- Type and scores: soft white `#f7fbff`.
- Buttons and rewards: electric mint `#3dffa8`.
- Pieces: candy-glossy blossoms with a soft highlight, a darker lower edge, and a short shadow. Each kind keeps its glyph: ● ▲ ■ ◆ ✚.
- A match gets a brief mint glow, then the pop and cascade.
- The feel is retro arcade plus a modern candy shop: cheerful, polished, and calm enough for a long session.

## Three earlier art directions

These remain switchable in Settings.

| Direction | Palette | Type | Board | Map |
|---|---|---|---|---|
| Sunny Cottage | Cream sky `#fff4dc`, coral `#e36b4a`, butter `#f0c14a`, leaf used only as a small accent | Palatino titles, Trebuchet UI | Warm wooden tray, glossy petal blooms | Sandy path through a bright cottage garden |
| Watercolour | Paper `#f7f1ea`, blush `#e7a0b5`, powder `#9bb7d4`, sage wash `#d5e4d4` | Light serif titles | Soft paper board, washed petals, faint pigment blooms | Pale path with watercolour beds |
| Jewel Night | Plum `#2a1844`, indigo `#1b1433`, gold `#e4c16a`, ruby and sapphire blooms | Georgia titles, gold chrome | Dark jewel tray so lit flowers glow | Lantern path through a night garden |

None of these, and not Midnight Candy, uses the earlier dark green field.
