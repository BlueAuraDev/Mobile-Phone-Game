#!/usr/bin/env node
/**
 * Bloom Run — render public/icon.svg to PNG app icons with Playwright.
 *
 *   npm run icons        → public/icons/icon-192.png, public/icons/icon-512.png
 *
 * Playwright is installed globally in this environment (no npm dependency).
 * The SVG is inlined into a blank page at the target size and the element is
 * screenshotted with an opaque background (the icon has its own dark
 * backdrop; omitBackground: false keeps the corners deterministic).
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const SRC = path.join(ROOT, 'public', 'icon.svg');
const OUT_DIR = path.join(ROOT, 'public', 'icons');
const SIZES = [192, 512];

async function main() {
  const svg = await readFile(SRC, 'utf8');
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 1 });
    for (const size of SIZES) {
      const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html,body{margin:0;background:#0e1116}
  #icon{width:${size}px;height:${size}px;display:block}
  #icon svg{width:100%;height:100%;display:block}
</style></head>
<body><div id="icon">${svg}</div></body></html>`;
      await page.setContent(html, { waitUntil: 'load' });
      const el = await page.$('#icon');
      const png = await el.screenshot({ type: 'png', omitBackground: false });
      const out = path.join(OUT_DIR, `icon-${size}.png`);
      await writeFile(out, png);
      console.log(`[icons] wrote ${path.relative(ROOT, out)} (${png.length} bytes)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[icons] failed:', err);
  process.exit(1);
});
