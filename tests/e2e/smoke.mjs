#!/usr/bin/env node
/**
 * Headless smoke: phone and desktop viewports, home → map → level 1 → stars.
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

function startServer() {
  return spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 8000) {
    try {
      const res = await fetch(BASE + '/index.html');
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

async function tapHint(page) {
  const hint = await page.evaluate(() => {
    const state = window.__bloom.state;
    const cols = state.board.cols;
    const groupAt = (start) => {
      const kind = state.board.cells[start]?.f;
      if (kind == null) return [];
      const seen = new Set([start]);
      const stack = [start];
      while (stack.length) {
        const cur = stack.pop();
        const r = Math.floor(cur / cols);
        const c = cur % cols;
        for (const n of [cur - cols, cur + cols, c > 0 ? cur - 1 : -1, c < cols - 1 ? cur + 1 : -1]) {
          if (n < 0 || n >= state.board.cells.length || seen.has(n)) continue;
          if (Math.abs((n % cols) - c) + Math.abs(Math.floor(n / cols) - r) !== 1) continue;
          if (state.board.cells[n].f === kind) {
            seen.add(n);
            stack.push(n);
          }
        }
      }
      return [...seen];
    };
    let best = -1;
    let bi = window.__bloom.hint();
    for (let i = 0; i < state.board.cells.length; i++) {
      const g = groupAt(i);
      if (g.length < 2) continue;
      let score = g.length;
      for (const goal of state.goals) {
        if (goal.type === 'collect' && (goal.have || 0) < goal.count && goal.kind === state.board.cells[i].f) score += 40 + g.length * 8;
      }
      if (score > best) {
        best = score;
        bi = i;
      }
    }
    return bi;
  });
  if (hint == null) throw new Error('no legal group');
  const box = await page.locator('[data-testid="board"]').boundingBox();
  const pt = await page.evaluate((i) => {
    const canvas = document.getElementById('board');
    const rect = canvas.getBoundingClientRect();
    // Ask the page for the cell center via a click-sized probe stored on the canvas dataset.
    return { i, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height } };
  }, hint);
  void box;
  // Click through the test hook after confirming the canvas is on screen, then
  // also send a real pointer event at the cell so touch targeting is exercised.
  const cell = await page.evaluate((i) => {
    const canvas = document.getElementById('board');
    const rect = canvas.getBoundingClientRect();
    const cols = 6;
    const rows = 7;
    const pad = 10;
    const gap = 6;
    const cssW = rect.width;
    const cssH = rect.height;
    const tile = Math.min((cssW - pad * 2 - gap * (cols - 1)) / cols, (cssH - pad * 2 - gap * (rows - 1)) / rows);
    const gridW = tile * cols + gap * (cols - 1);
    const gridH = tile * rows + gap * (rows - 1);
    const ox = (cssW - gridW) / 2;
    const oy = (cssH - gridH) / 2;
    const r = Math.floor(i / cols);
    const c = i % cols;
    return {
      x: rect.left + ox + c * (tile + gap) + tile / 2,
      y: rect.top + oy + r * (tile + gap) + tile / 2,
    };
  }, hint);
  void pt;
  await page.mouse.click(cell.x, cell.y);
  await page.waitForTimeout(500);
}

async function runViewport(browser, name, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(BASE + '/index.html?test', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__bloom);
  await page.screenshot({ path: path.join(OUT, `${name}-home.png`) });
  await page.click('#btn-home-settings');
  await page.click('[data-testid="toggle-sound"]');
  await page.click('[data-testid="btn-close"]');
  await page.click('[data-testid="btn-play"]');
  await page.waitForSelector('[data-testid="screen-map"]:not([hidden])');
  await page.screenshot({ path: path.join(OUT, `${name}-map.png`) });
  await page.click('[data-testid="level-1"]');
  await page.click('[data-testid="btn-start-level"]');
  await page.waitForSelector('[data-testid="screen-play"]:not([hidden])');
  const before = await page.evaluate(() => window.__bloom.state.score);
  await tapHint(page);
  const after = await page.evaluate(() => window.__bloom.state && window.__bloom.state.score);
  if (!(after > before)) throw new Error(name + ' tap did not score');
  await page.screenshot({ path: path.join(OUT, `${name}-level.png`) });

  for (let n = 0; n < 80; n++) {
    const phase = await page.evaluate(() => window.__bloom.state && window.__bloom.state.phase);
    if (phase !== 'play') break;
    await tapHint(page);
  }
  await page.waitForSelector('[data-testid="screen-win"]');
  await page.screenshot({ path: path.join(OUT, `${name}-stars.png`) });
  if (errors.length) throw new Error(name + ' console errors: ' + errors.join(' | '));
  await page.close();
}

const server = startServer();
const killer = () => {
  try { server.kill('SIGTERM'); } catch { /* ignore */ }
};
process.on('SIGINT', killer);
process.on('SIGTERM', killer);

try {
  await mkdir(OUT, { recursive: true });
  await waitForServer();
  const browser = await chromium.launch({ headless: true });
  await runViewport(browser, 'phone', { width: 390, height: 844 });
  await runViewport(browser, 'desktop', { width: 1280, height: 800 });
  await browser.close();
  console.log('smoke ok');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  killer();
}
