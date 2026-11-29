/* eslint-env serviceworker */
/**
 * Bloom Run — service worker: offline app shell.
 *
 * Strategy
 *   - App shell (index.html, every module under src/, styles, manifest,
 *     icons) is precached on install under a VERSIONED cache name and served
 *     cache-first. Bump CACHE_VERSION whenever any listed file changes; the
 *     old cache is deleted on activate. The Pages workflow also stamps the
 *     commit SHA into CACHE_VERSION on every deploy, so installed players
 *     never run a new index.html against stale cached modules.
 *   - Navigation requests (opening the app) are network-first so a fresh
 *     deploy is picked up when online, falling back to the cached index.html
 *     when offline.
 *   - skipWaiting() + clients.claim() so a new worker takes over immediately
 *     (the game saves after every tap, so there is nothing to lose).
 *
 * Location independence
 *   This file lives at public/sw.js but is registered with the app root as
 *   its scope (the dev server sends `Service-Worker-Allowed: /`; the GitHub
 *   Pages workflow copies it to the site root instead). All asset URLs are
 *   therefore resolved against `self.registration.scope`, never against the
 *   script's own URL, so the same file works from either location and under
 *   a repository sub-path such as https://user.github.io/Mobile-Phone-Game/.
 */

const CACHE_VERSION = 'v2';
const CACHE_NAME = `bloomrun-shell-${CACHE_VERSION}`;

/** App-shell files, relative to the registration scope (the app root). */
const SHELL_FILES = [
  'index.html',
  'src/main.js',
  'src/engine/rng.js',
  'src/engine/grid.js',
  'src/engine/charms.js',
  'src/engine/run.js',
  'src/engine/unlocks.js',
  'src/ui/board.js',
  'src/ui/screens.js',
  'src/ui/fx.js',
  'src/ui/i18n.js',
  'src/platform/storage.js',
  'src/platform/audio.js',
  'src/platform/haptics.js',
  'src/platform/time.js',
  'styles/base.css',
  'styles/board.css',
  'styles/screens.css',
  'styles/palettes.css',
  'public/manifest.webmanifest',
  'public/icon.svg',
  'public/icons/icon-192.png',
  'public/icons/icon-512.png',
];

/** Absolute URL of the app root (ends with '/'). */
function scopeUrl() {
  return self.registration && self.registration.scope
    ? self.registration.scope
    : new URL('./', self.location.href).href;
}

const shellUrls = () => SHELL_FILES.map((p) => new URL(p, scopeUrl()).href);
const indexUrl = () => new URL('index.html', scopeUrl()).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Add files one by one so a single missing optional asset (e.g. an
      // icon not generated yet) does not abort the whole install.
      await Promise.all(
        shellUrls().map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'no-cache' });
            if (res.ok) await cache.put(url, res);
          } catch {
            /* offline during install: served from network later */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Remove every cache of ours that is not the current version.
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith('bloomrun-shell-') && n !== CACHE_NAME)
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

/** Is this a same-origin GET we should handle at all? */
function isCacheable(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  // Only handle things inside our scope.
  return url.href.startsWith(scopeUrl());
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (!isCacheable(request)) return;

  // Navigations: network-first, fall back to the cached shell.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          // Keep the shell copy current for the next offline launch.
          if (fresh.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(indexUrl(), fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          const cached = await caches.match(indexUrl(), { ignoreSearch: true });
          return cached || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
        }
      })(),
    );
    return;
  }

  // Everything else: cache-first (query string ignored so ?test works),
  // then network; successful network responses for shell files are cached.
  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const res = await fetch(request);
        if (res.ok && shellUrls().includes(new URL(request.url).href.split('?')[0])) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, res.clone()).catch(() => {});
        }
        return res;
      } catch (err) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })(),
  );
});

// Allow the page to ask the waiting worker to activate (optional helper).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
