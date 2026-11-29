/**
 * Bloom Run — haptics (platform layer).
 *
 * Contract (docs/ARCHITECTURE.md → Platform contracts):
 *   export function makeHaptics() → { enabled, setEnabled(b), tap(), bloom(), win() }
 *
 * Patterns follow docs/DESIGN.md → Feedback:
 *   clear   → 10 ms            (tap)
 *   Bloom   → 10 · 30 · 10 ms  (bloom)
 *   board won → 20 ms          (win)
 * Invalid taps deliberately have no haptic (the UI never calls us for them).
 *
 * `navigator.vibrate` is only present on Android browsers; iOS Safari has no
 * web vibration API at all. Every call is guarded and never throws. Browsers
 * also ignore vibrate() outside a user gesture — our calls always happen
 * inside a pointer handler so that is fine.
 */

/**
 * @param {object} [opts]
 * @param {(pattern: number|number[]) => boolean} [opts.vibrate]  injectable for tests
 * @returns {{ enabled: boolean, supported: boolean, setEnabled(b: boolean): void, tap(): void, bloom(): void, win(): void }}
 */
export function makeHaptics(opts = {}) {
  let enabled = true;

  /** Resolve a bound vibrate function, or null when unsupported. */
  function resolveVibrate() {
    if (typeof opts.vibrate === 'function') return opts.vibrate;
    try {
      const nav = globalThis.navigator;
      if (nav && typeof nav.vibrate === 'function') return nav.vibrate.bind(nav);
    } catch {
      /* navigator access can throw in exotic embeddings */
    }
    return null;
  }

  const supported = resolveVibrate() !== null;

  /** Fire a vibration pattern if enabled and supported. Never throws. */
  function buzz(pattern) {
    if (!enabled) return;
    const vibrate = resolveVibrate();
    if (!vibrate) return;
    try {
      vibrate(pattern);
    } catch {
      /* ignore: some browsers throw when the document is hidden */
    }
  }

  return {
    get enabled() {
      return enabled;
    },
    set enabled(b) {
      enabled = !!b;
    },
    /** true when navigator.vibrate exists (not whether the device can buzz). */
    supported,
    setEnabled(b) {
      enabled = !!b;
      // Turning haptics off mid-pattern: cancel anything still running.
      if (!enabled) {
        const vibrate = resolveVibrate();
        try {
          vibrate && vibrate(0);
        } catch {
          /* ignore */
        }
      }
    },
    /** Successful clear: a single short pulse. */
    tap() {
      buzz(10);
    },
    /** Bloom (group of 6+): short-long-short. */
    bloom() {
      buzz([10, 30, 10]);
    },
    /** Board / run won: one firmer pulse. */
    win() {
      buzz(20);
    },
  };
}
