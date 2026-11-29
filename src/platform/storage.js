/**
 * Bloom Run — persistent storage (platform layer).
 *
 * Contract (docs/ARCHITECTURE.md → Platform contracts):
 *   export const KEYS = { run, profile, settings }
 *   export function load(key, fallback)   → parsed JSON value, or `fallback`
 *   export function save(key, value)      → true if written to localStorage
 *   export function remove(key)           → true if removed from localStorage
 *
 * Guarantees:
 *   - NEVER throws. Private browsing, a disabled Storage API, quota errors,
 *     corrupt JSON and a missing `localStorage` global all degrade silently.
 *   - When localStorage is unusable, values still round-trip for the lifetime
 *     of the page through an in-memory fallback, so a session in private mode
 *     keeps working (it simply does not survive a reload).
 *   - `load` only returns `fallback` when nothing valid is stored; it never
 *     returns `undefined` unless that is the fallback.
 *
 * The backing store is looked up on every call (`globalThis.localStorage`),
 * which keeps the module side-effect free at import time and lets unit tests
 * swap in fakes.
 */

/** localStorage keys. Versioned so a future schema change can migrate. */
export const KEYS = Object.freeze({
  run: 'bloomrun.run.v1',
  profile: 'bloomrun.profile.v1',
  settings: 'bloomrun.settings.v1',
});

/** In-memory mirror used when localStorage is missing or throws. */
const memory = new Map();

/**
 * Resolve the Storage object, or null when unavailable. Merely touching
 * `localStorage` can throw (Safari private mode, sandboxed iframes, blocked
 * cookies), hence the try/catch around a property read.
 */
function store() {
  try {
    const ls = globalThis.localStorage;
    if (!ls || typeof ls.getItem !== 'function') return null;
    return ls;
  } catch {
    return null;
  }
}

/**
 * Read and JSON-parse a value.
 * @template T
 * @param {string} key
 * @param {T} fallback   returned when the key is absent or unreadable
 * @returns {T|any}
 */
export function load(key, fallback) {
  // Prefer the durable store; fall back to the in-memory mirror.
  const ls = store();
  if (ls) {
    try {
      const raw = ls.getItem(key);
      if (raw !== null && raw !== undefined) {
        try {
          return JSON.parse(raw);
        } catch {
          // Corrupt entry: fall through to memory/fallback rather than crash.
        }
      }
    } catch {
      // getItem itself threw: treat as unavailable.
    }
  }
  if (memory.has(key)) {
    try {
      return JSON.parse(memory.get(key));
    } catch {
      /* unreachable in practice; memory only holds our own JSON */
    }
  }
  return fallback;
}

/**
 * JSON-serialise and write a value.
 * @param {string} key
 * @param {any} value   anything JSON.stringify accepts. `undefined` removes the key.
 * @returns {boolean}   true when the value reached localStorage
 */
export function save(key, value) {
  if (value === undefined) return remove(key);
  let raw;
  try {
    raw = JSON.stringify(value);
  } catch {
    return false; // cyclic / BigInt etc. — refuse quietly
  }
  if (typeof raw !== 'string') return false;

  // Always keep the memory mirror current so load() stays consistent even
  // when the durable write below fails (quota, private mode).
  memory.set(key, raw);

  const ls = store();
  if (!ls) return false;
  try {
    ls.setItem(key, raw);
    return true;
  } catch {
    return false; // QuotaExceededError, SecurityError, ...
  }
}

/**
 * Remove a key from every store.
 * @param {string} key
 * @returns {boolean} true when localStorage accepted the removal
 */
export function remove(key) {
  memory.delete(key);
  const ls = store();
  if (!ls) return false;
  try {
    ls.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
