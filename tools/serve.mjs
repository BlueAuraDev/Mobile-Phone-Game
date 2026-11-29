#!/usr/bin/env node
/**
 * Bloom Run — zero-dependency static dev server.
 *
 *   npm start                 → http://localhost:4173/index.html
 *   PORT=5000 npm start       → custom port
 *   ROOT=/path node tools/serve.mjs   → serve another directory (used by tests)
 *   HOST=127.0.0.1 npm start  → bind to one interface only (default: all)
 *
 * Serves the repository root (one level above tools/). The game is plain
 * ES modules so any static server works, but this one:
 *   - sends correct MIME types for .html .js .mjs .css .json .webmanifest .svg .png
 *   - sends `Cache-Control: no-store` on everything (dev: always fresh)
 *   - sends `Service-Worker-Allowed: /` on sw.js so a worker served from
 *     /public/sw.js may register with scope '/' (by default a worker's max
 *     scope is its own directory)
 *   - aliases `/sw.js` to `public/sw.js`, mirroring what the GitHub Pages
 *     workflow does by copying the file, so the app can always register the
 *     root copy first and never attempts a registration the browser rejects
 *   - maps directory requests to index.html; no SPA fallback (404 otherwise)
 *   - refuses path traversal and hidden files
 */

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.ROOT || path.join(HERE, '..'));
const PORT = Number(process.env.PORT) || 4173;
// No HOST → Node listens dual-stack (:: and 0.0.0.0), so both `localhost`
// resolutions (127.0.0.1 and ::1) work and a phone on the same Wi-Fi can
// open http://<your-ip>:4173/ to play-test. Set HOST=127.0.0.1 to restrict.
const HOST = process.env.HOST || undefined;

/** Content types. Anything else is served as application/octet-stream. */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

/**
 * Resolve a request URL to an absolute file path inside ROOT, or null when
 * the path escapes the root or targets a dot-file/dot-directory.
 */
function resolvePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  // Normalise and strip any leading '..' segments.
  const normalised = path.posix.normalize('/' + decoded.replace(/\\/g, '/'));
  if (normalised.split('/').some((seg) => seg.startsWith('.') && seg !== '.' && seg !== '')) {
    return null; // hidden files (.git, .github, .env ...)
  }
  const abs = path.join(ROOT, normalised);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;
  return abs;
}

const server = http.createServer(async (req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  // Root-level service worker alias (see header).
  const pathname = url.pathname === '/sw.js' ? '/public/sw.js' : url.pathname;
  let filePath = resolvePath(pathname);
  if (!filePath) return send(res, 403, 'Forbidden');

  try {
    let info = await stat(filePath);
    if (info.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      info = await stat(filePath);
    }
    if (!info.isFile()) return send(res, 404, 'Not Found');

    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': String(info.size),
      'Cache-Control': 'no-store',
      // Loosen nothing else; same-origin only. These two make module
      // scripts and the SW behave like production.
      'X-Content-Type-Options': 'nosniff',
    };
    if (path.basename(filePath) === 'sw.js') {
      // Let /public/sw.js claim scope '/' (see header comment).
      headers['Service-Worker-Allowed'] = '/';
    }

    res.writeHead(200, headers);
    if (method === 'HEAD') return res.end();
    const stream = createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) send(res, 500, 'Read error');
      else res.destroy();
    });
    stream.pipe(res);
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return send(res, 404, 'Not Found');
    return send(res, 500, 'Server error');
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[serve] port ${PORT} is already in use. Try: PORT=4174 npm start`);
  } else {
    console.error('[serve] failed to start:', err.message);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] Bloom Run dev server`);
  console.log(`[serve] root  ${ROOT}`);
  console.log(`[serve] url   http://localhost:${PORT}/index.html`);
});

// Clean exit on Ctrl-C / SIGTERM (the e2e harness relies on SIGTERM).
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    // Don't hang on keep-alive sockets.
    setTimeout(() => process.exit(0), 500).unref();
  });
}
