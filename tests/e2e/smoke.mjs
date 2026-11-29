#!/usr/bin/env node
/**
 * Bloom Run — end-to-end smoke test (plain Playwright script, not @playwright/test).
 *
 *   npm run test:e2e            (PORT / HEADLESS=0 / ROOT env vars optional)
 *
 * What it does
 *   1. spawns tools/serve.mjs, waits until it answers
 *   2. opens http://localhost:4173/index.html?test on a 390×844 phone
 *      viewport (deviceScaleFactor 2) and waits for window.__bloom
 *   3. home screenshot → starts Season → finds a valid group by reading
 *      window.__bloom.state.grid → taps it → asserts score increased
 *   4. reloads mid-run → asserts the recap card → Continue
 *   5. opens Settings → toggles Reduce effects + Large text → asserts the
 *      <html> class/attributes → closes settings → reload → large text persists
 *   6. plays on until board 1 is won → asserts the board-cleared card has its
 *      explicit "Pick a charm" button (btn-board-next) → the draft shows an
 *      example line per charm → picking one starts board 2 with 10 moves
 *   7. screenshots every step into tests/e2e/out/
 *   Also checks the first-run coach toasts (#toast): beat 1 before the first
 *   tap, beat 2 right after the first clear.
 *   Fails on ANY console error or pageerror, exits non-zero on failure and
 *   always kills the server (also when the harness itself gets SIGINT /
 *   SIGTERM, so a CI timeout never leaves a stale server on the port).
 *
 * Selectors
 *   Primary selectors are data-testid attributes the UI must provide:
 *     screen-home, btn-season, btn-daily, btn-zen, btn-settings,
 *     screen-recap, btn-continue, screen-settings, toggle-reduce,
 *     toggle-large, btn-close, tile-<index>, score, btn-menu,
 *     btn-board-next, charm-example, charm-<id>, screen-draft
 *   Each has a structural fallback (data-screen / data-setting / data-i /
 *   #score-label / #menu-btn) so the test still runs against the current
 *   markup, but the testids are the contract.
 */

import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const OUT = path.join(HERE, 'out');
const PORT = Number(process.env.PORT) || 4173;
const BASE = `http://localhost:${PORT}`;
const HEADLESS = process.env.HEADLESS !== '0';
const STEP_TIMEOUT = 10_000;

// ---------------------------------------------------------------------------
// Selectors: data-testid first, structural fallback second.
// ---------------------------------------------------------------------------
const SEL = {
  screenHome: '[data-testid="screen-home"], [data-screen="home"]',
  btnSeason: '[data-testid="btn-season"], [data-screen="home"] .actions > button.primary',
  btnDaily: '[data-testid="btn-daily"]',
  btnZen: '[data-testid="btn-zen"]',
  btnSettings: '[data-testid="btn-settings"]',
  screenRecap: '[data-testid="screen-recap"], [data-screen="recap"]',
  btnContinue: '[data-testid="btn-continue"], [data-screen="recap"] button.primary',
  screenSettings: '[data-testid="screen-settings"], [data-screen="settings"]',
  toggleReduce: '[data-testid="toggle-reduce"], [data-setting="reduceEffects"]',
  toggleLarge: '[data-testid="toggle-large"], [data-setting="largeText"]',
  btnClose: '[data-testid="btn-close"], [data-screen="settings"] .actions button.primary',
  tile: (i) => `[data-testid="tile-${i}"], .tile[data-i="${i}"]`,
  anyTile: '[data-testid^="tile-"], .tile[data-i]',
  score: '[data-testid="score"], #score-label',
  btnMenu: '[data-testid="btn-menu"], #menu-btn',
  toast: '#toast',
  btnBoardNext: '[data-testid="btn-board-next"], [data-screen="boardWon"] .actions button.primary',
  screenDraft: '[data-testid="screen-draft"], [data-screen="draft"]',
  charmExample: '[data-testid="charm-example"]',
  anyCharmCard: '[data-screen="draft"] button.charm-card',
};

// ---------------------------------------------------------------------------
// Tiny group finder (mirrors engine wild rule: WILD matches any kind).
// ---------------------------------------------------------------------------
const WILD = 5;
const EMPTY = -1;

/**
 * Return the index of a tile that belongs to a connected group of ≥ 2
 * non-wild tiles, preferring the SMALLEST such group: a pair scores 40,
 * comfortably below board 1's target of 300, so the tap cannot win the board
 * and the run is still mid-play for the reload/recap step. Null if none.
 */
function findValidTap({ cols, rows, cells }) {
  const seen = new Set();
  let best = null;
  for (let start = 0; start < cells.length; start++) {
    const kind = cells[start];
    if (kind === EMPTY || kind === WILD || seen.has(start)) continue;
    // Flood fill from a non-wild tile; wilds join the group.
    const stack = [start];
    const group = [];
    const local = new Set([start]);
    while (stack.length) {
      const i = stack.pop();
      group.push(i);
      const r = Math.floor(i / cols);
      const c = i % cols;
      const nbrs = [];
      if (r > 0) nbrs.push(i - cols);
      if (r < rows - 1) nbrs.push(i + cols);
      if (c > 0) nbrs.push(i - 1);
      if (c < cols - 1) nbrs.push(i + 1);
      for (const n of nbrs) {
        if (local.has(n)) continue;
        const k = cells[n];
        if (k === kind || k === WILD) {
          local.add(n);
          stack.push(n);
        }
      }
    }
    for (const i of group) if (cells[i] !== WILD) seen.add(i);
    if (group.length >= 2 && (!best || group.length < best.size)) best = { index: start, size: group.length, kind };
  }
  return best;
}

/** Same flood fill, preferring the LARGEST group: used to fill the bar quickly. */
function findBiggestGroup({ cols, rows, cells }) {
  const seen = new Set();
  let best = null;
  for (let start = 0; start < cells.length; start++) {
    const kind = cells[start];
    if (kind === EMPTY || kind === WILD || seen.has(start)) continue;
    const stack = [start];
    const local = new Set([start]);
    let size = 0;
    while (stack.length) {
      const i = stack.pop();
      size += 1;
      const r = Math.floor(i / cols);
      const c = i % cols;
      for (const n of [r > 0 ? i - cols : -1, r < rows - 1 ? i + cols : -1, c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1]) {
        if (n < 0 || local.has(n)) continue;
        if (cells[n] === kind || cells[n] === WILD) {
          local.add(n);
          stack.push(n);
        }
      }
    }
    for (const i of local) if (cells[i] !== WILD) seen.add(i);
    if (size >= 2 && (!best || size > best.size)) best = { index: start, size, kind };
  }
  return best;
}

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------
const log = (...a) => console.log('[e2e]', ...a);
const errors = []; // console errors + page errors
let shot = 0;

/** Wait until the dev server answers (or give up). */
async function waitForServer(url, ms = 15_000, child = null) {
  const until = Date.now() + ms;
  let lastErr;
  while (Date.now() < until) {
    // Fail fast if our server died (e.g. EADDRINUSE) rather than happily
    // talking to whatever foreign process holds the port.
    if (child && child.exitCode !== null) {
      throw new Error(`dev server exited with code ${child.exitCode} before it answered (port ${PORT} in use?)`);
    }
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  const cause = lastErr && lastErr.cause ? ` (${lastErr.cause.code || lastErr.cause.message})` : '';
  throw new Error(`server did not start at ${url}: ${lastErr && lastErr.message}${cause}`);
}

function startServer() {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => process.stdout.write(`[serve] ${d}`));
  child.stderr.on('data', (d) => process.stderr.write(`[serve] ${d}`));
  return child;
}

function stopServer(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null || child.killed) return resolve();
    const force = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        /* ignore */
      }
    }, 2000);
    child.once('exit', () => {
      clearTimeout(force);
      resolve();
    });
    child.kill('SIGTERM');
  });
}

async function screenshot(page, name) {
  shot += 1;
  const file = path.join(OUT, `${String(shot).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  log(`screenshot ${path.relative(ROOT, file)}`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const server = startServer();
  let browser;
  let failed = false;
  let page;

  // If the harness is killed, take the server down with it.
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.once(sig, async () => {
      log(`${sig}: shutting down`);
      if (browser) await browser.close().catch(() => {});
      await stopServer(server);
      process.exit(1);
    });
  }

  /** Run one named step; on failure take a screenshot and rethrow. */
  async function step(name, fn) {
    log(`step: ${name}`);
    try {
      await fn();
    } catch (err) {
      failed = true;
      log(`FAILED: ${name}`);
      if (page) await screenshot(page, `failure-${name}`).catch(() => {});
      throw err;
    }
  }

  try {
    await waitForServer(`${BASE}/index.html`, 15_000, server);
    browser = await chromium.launch({ headless: HEADLESS });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block', // keep the dev run deterministic (no stale cache)
    });
    page = await context.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT);

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
        log(`console.error: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
      log(`pageerror: ${err.message}`);
    });

    const bloom = () => page.evaluate(() => window.__bloom);
    const state = async () => {
      const s = await page.evaluate(() => {
        const st = window.__bloom && window.__bloom.state;
        if (!st) return null;
        // Int8Array does not survive JSON; normalise the grid cells.
        return { ...st, grid: st.grid ? { ...st.grid, cells: Array.from(st.grid.cells) } : null };
      });
      if (!s) throw new Error('window.__bloom.state is not available');
      return s;
    };
    const waitForBloom = () =>
      page.waitForFunction(() => window.__bloom && typeof window.__bloom.step === 'function');

    await step('open-home', async () => {
      await page.goto(`${BASE}/index.html?test`, { waitUntil: 'load' });
      await waitForBloom();
      await page.waitForSelector(SEL.screenHome, { state: 'visible' });
      await screenshot(page, 'home');
    });

    await step('start-season', async () => {
      await page.click(SEL.btnSeason);
      await page.waitForFunction(() => {
        const s = window.__bloom && window.__bloom.state;
        return s && s.mode === 'season' && s.phase === 'play';
      });
      await page.waitForSelector(SEL.anyTile, { state: 'visible' });
      // Give the board a beat to finish its spawn animation.
      await page.waitForTimeout(300);
      await screenshot(page, 'season-board');
    });

    await step('valid-tap-scores', async () => {
      const before = await state();
      if (!before.grid) throw new Error('state.grid missing');
      // First-run coach, beat 1: the tap line is up and a whole group pulses.
      const toast1 = await page.evaluate((sel) => {
        const t = document.querySelector(sel);
        return { text: t ? t.textContent : '', shown: !!t && t.classList.contains('show'), pulsing: document.querySelectorAll('.tile.pulse').length };
      }, SEL.toast);
      if (!toast1.shown || !/tap any group/i.test(toast1.text)) throw new Error(`coach beat 1 missing: ${JSON.stringify(toast1)}`);
      if (toast1.pulsing < 2) throw new Error(`expected the whole best group to pulse, got ${toast1.pulsing} tile(s)`);
      const pick = findValidTap(before.grid);
      if (!pick) throw new Error('no valid group found on the opening board (grid should always have one)');
      log(`tapping tile ${pick.index} (kind ${pick.kind}, group of ${pick.size})`);
      const scoreBefore = before.score | 0;
      await page.click(SEL.tile(pick.index));
      await page.waitForFunction(
        (prev) => window.__bloom && window.__bloom.state && (window.__bloom.state.score | 0) > prev,
        scoreBefore,
      );
      const after = await state();
      if (!(after.score > scoreBefore)) throw new Error(`score did not increase (${scoreBefore} → ${after.score})`);
      log(`score ${scoreBefore} → ${after.score}`);
      // Beat 2 follows the first clear: "Fill the bar before your moves run out".
      await page.waitForFunction((sel) => {
        const t = document.querySelector(sel);
        return !!t && t.classList.contains('show') && /fill the bar/i.test(t.textContent);
      }, SEL.toast);
      const movesText = await page.textContent('#moves-label');
      if (!/moves left/.test(movesText)) throw new Error(`moves label should read "N moves left", got "${movesText}"`);
      // The HUD should show the new score somewhere in its text.
      const hud = await page.textContent(SEL.score).catch(() => '');
      if (hud && !hud.includes(String(after.score))) {
        throw new Error(`score element text "${hud.trim()}" does not show ${after.score}`);
      }
      await page.waitForTimeout(400); // let the fall animation settle for the screenshot
      await screenshot(page, 'after-tap');
    });

    await step('reload-shows-recap', async () => {
      await page.reload({ waitUntil: 'load' });
      await waitForBloom();
      await page.waitForSelector(SEL.screenRecap, { state: 'visible' });
      await screenshot(page, 'recap');
      await page.click(SEL.btnContinue);
      await page.waitForSelector(SEL.screenRecap, { state: 'hidden' });
      await page.waitForSelector(SEL.anyTile, { state: 'visible' });
      const s = await state();
      // Normally 'play'; a lucky opening tap can already have won the board,
      // in which case the draft/won card is the correct thing to resume into.
      if (s.phase === 'ended') throw new Error(`run should still be live after Continue, got phase '${s.phase}'`);
      await screenshot(page, 'continued');
    });

    await step('settings-toggles', async () => {
      // Settings are reached from the in-game menu (pause sheet) → Settings.
      await page.click(SEL.btnMenu);
      await page.waitForSelector(SEL.btnSettings, { state: 'visible' });
      await page.click(SEL.btnSettings);
      await page.waitForSelector(SEL.screenSettings, { state: 'visible' });
      await screenshot(page, 'settings');

      const htmlFlags = () =>
        page.evaluate(() => {
          const h = document.documentElement;
          return {
            classes: [...h.classList],
            reduce: h.classList.contains('reduce-effects') || h.hasAttribute('data-reduce-effects'),
            large: h.classList.contains('large-text') || h.hasAttribute('data-large-text'),
          };
        });

      const flags0 = await htmlFlags();
      if (flags0.reduce || flags0.large) throw new Error(`unexpected initial html flags: ${JSON.stringify(flags0)}`);

      await page.click(SEL.toggleReduce);
      await page.waitForFunction((sel) => {
        const el = document.querySelector(sel);
        return el && (el.getAttribute('aria-checked') === 'true' || el.checked === true);
      }, SEL.toggleReduce);
      await page.waitForFunction(
        () => document.documentElement.classList.contains('reduce-effects') ||
          document.documentElement.hasAttribute('data-reduce-effects') ||
          !!document.querySelector('.grid.reduce-effects'),
      );

      await page.click(SEL.toggleLarge);
      await page.waitForFunction(() => document.documentElement.classList.contains('large-text') ||
        document.documentElement.hasAttribute('data-large-text'));

      const flags1 = await htmlFlags();
      log(`html classes after toggles: ${flags1.classes.join(' ') || '(none)'}`);
      if (!flags1.large) throw new Error('html.large-text not applied');
      await screenshot(page, 'settings-toggled');

      await page.click(SEL.btnClose);
      await page.waitForSelector(SEL.screenSettings, { state: 'hidden' });
      await screenshot(page, 'board-large-text');
    });

    await step('settings-persist', async () => {
      await page.reload({ waitUntil: 'load' });
      await waitForBloom();
      const large = await page.evaluate(() => document.documentElement.classList.contains('large-text') ||
        document.documentElement.hasAttribute('data-large-text'));
      if (!large) throw new Error('large-text did not persist across reload');
      await screenshot(page, 'after-reload-persisted');
    });

    await step('board-cleared-card-and-draft', async () => {
      // Back into the run (recap → Continue), then clear the biggest group
      // until the bar fills. busy stays true until each step's grid rests.
      await page.waitForSelector(SEL.screenRecap, { state: 'visible' });
      await page.click(SEL.btnContinue);
      await page.waitForSelector(SEL.screenRecap, { state: 'hidden' });
      const waitIdle = () => page.waitForFunction(() => window.__bloom && !window.__bloom.busy);
      await waitIdle();
      for (let i = 0; i < 12; i++) {
        const s = await state();
        if (s.phase !== 'play') break;
        const g = findBiggestGroup(s.grid);
        if (!g) throw new Error('no group to tap');
        await page.evaluate((index) => window.__bloom.step({ type: 'tap', index }), g.index);
        await waitIdle();
      }
      const s = await state();
      if (s.phase === 'ended') throw new Error('ran out of moves before filling the bar (unexpected on board 1)');
      // The board-cleared card: explicit button, no tap-anywhere dismissal.
      await page.waitForSelector(SEL.btnBoardNext, { state: 'visible' });
      const card = await page.evaluate(() => {
        const el = document.querySelector('[data-screen="boardWon"]');
        return { role: el && el.getAttribute('role'), title: el ? el.querySelector('h2').textContent : '' };
      });
      if (card.role === 'button') throw new Error('board-cleared card must not dismiss on tap-anywhere');
      if (!/cleared/i.test(card.title)) throw new Error(`unexpected card title "${card.title}"`);
      await screenshot(page, 'board-cleared');
      await page.click(SEL.btnBoardNext); // waits out the card's input grace
      await page.waitForSelector(SEL.screenDraft, { state: 'visible' });
      const examples = await page.locator(SEL.charmExample).count();
      const options = (await state()).draft || [];
      if (examples !== options.length) throw new Error(`expected an example line per draft card (${options.length}), found ${examples}`);
      await screenshot(page, 'draft');
      await page.locator(SEL.anyCharmCard).first().click();
      await page.waitForFunction(() => {
        const st = window.__bloom && window.__bloom.state;
        return st && st.phase === 'play' && st.boardIndex === 1;
      });
      await waitIdle();
      const next = await state();
      if (next.charms.length !== 1) throw new Error(`expected one charm after the pick, got ${JSON.stringify(next.charms)}`);
      if (next.moves !== 10) throw new Error(`a move was spent while the draft closed (moves=${next.moves})`);
      await screenshot(page, 'board-2');
    });

    if (errors.length) {
      failed = true;
      throw new Error(`${errors.length} console/page error(s):\n  ${errors.join('\n  ')}`);
    }
    log('PASS');
  } catch (err) {
    failed = true;
    console.error('[e2e] FAIL:', err && err.stack ? err.stack : err);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await stopServer(server);
  }
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('[e2e] fatal:', err);
  process.exit(1);
});
