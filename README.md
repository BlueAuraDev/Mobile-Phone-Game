# Bloom Run

A pocket garden puzzle for phones. Tap a group of two or more matching flowers and they clear. Tiles fall, new blooms grow in, and each level asks for a score, a harvest, or a cleared patch of weeds, frost, or stones.

The garden path has **36 levels in four worlds**. A level takes a minute or two. Clearing the path, retrying, and chasing three stars is meant to last hours, not seconds. Progress, stars, petals, and unlocks stay in `localStorage` on the device. There are no ads, accounts, or tracking.

## How a session works

- **Play** opens the garden map. The next level unlocks when the previous one is cleared with at least one star.
- **Stars.** One star for the win. Two and three stars for finishing with spare moves.
- **Petals.** Five lives. A failed campaign attempt spends one. A petal returns every eight minutes. Daily Garden and Endless Beds do not spend petals.
- **Daily Garden** opens after level 3. **Endless Beds** opens after level 6.
- Level 1 teaches the tap. Pause holds a short how-to-play.
- Settings: sound, vibration, and reduce motion.

Design notes live in [`docs/design.md`](docs/design.md).

## Running it

Requires Node 22+. The game is plain ES modules and must be served over http.

```sh
npm start          # http://localhost:4173/index.html
npm test           # unit tests
npm run test:e2e   # Playwright smoke on phone and desktop viewports
```

The e2e test needs Playwright's Chromium (`npm i -D playwright && npx playwright install chromium` if it is not already installed).

## Sound

All sound effects are synthesized in the browser with the Web Audio API (`src/platform/audio.js`). There are no sample files.

## Deploy

Pushing to the default branch runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml) and publishes the repository root to GitHub Pages. The site stays static.

## License

MIT.
