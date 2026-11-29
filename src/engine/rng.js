/**
 * rng.js — deterministic pseudo-random numbers for Bloom Run.
 *
 * Implementation: mulberry32 (32-bit state, fast, good enough for a puzzle game).
 * String seeds are hashed with `hashString`; numeric seeds are used directly.
 * The state is a single unsigned 32-bit integer, so `rng.state()` is a tiny
 * JSON-serialisable object and `makeRng.from(state)` restores it exactly.
 *
 * Pure: no Date, no Math.random.
 */

/**
 * Deterministic 32-bit hash of a string (FNV-1a with a murmur3-style final mix).
 * Used for daily seeds such as "2026-11-29".
 * @param {string} str
 * @returns {number} unsigned 32-bit integer
 */
export function hashString(str) {
  const s = String(str);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final avalanche so similar strings land far apart.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Turn any seed (string | number | other) into an unsigned 32-bit state word. */
function seedToState(seed) {
  if (typeof seed === 'number' && Number.isInteger(seed)) return seed >>> 0;
  return hashString(String(seed));
}

/** Build an rng object around a mutable 32-bit state word. */
function fromWord(word) {
  let a = word >>> 0;

  /** @returns {number} float in [0, 1) */
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** @param {number} n @returns {number} integer in [0, n) (0 when n <= 0) */
  function int(n) {
    if (!(n > 0)) return 0;
    return Math.floor(next() * n);
  }

  /** @template T @param {T[]} array @returns {T|undefined} */
  function pick(array) {
    if (!array || array.length === 0) return undefined;
    return array[int(array.length)];
  }

  /** Fisher–Yates on a copy; the input array is never mutated. */
  function shuffle(array) {
    const out = Array.from(array);
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /** @returns {{algo:'mulberry32', a:number}} serialisable snapshot */
  function state() {
    return { algo: 'mulberry32', a: a >>> 0 };
  }

  return { next, int, pick, shuffle, state };
}

/**
 * Create a new rng from a seed.
 * @param {string|number} seed
 */
export function makeRng(seed) {
  return fromWord(seedToState(seed === undefined ? 'bloom' : seed));
}

/**
 * Restore an rng from a snapshot produced by `rng.state()`.
 * Tolerates a bare number for convenience.
 * @param {{a:number}|number} state
 */
makeRng.from = function from(state) {
  if (typeof state === 'number') return fromWord(state);
  if (!state || typeof state.a !== 'number') {
    throw new TypeError('makeRng.from: expected { a: number }');
  }
  return fromWord(state.a);
};
