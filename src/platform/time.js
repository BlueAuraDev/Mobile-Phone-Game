/**
 * Bloom Run — session clock (platform layer).
 *
 * Contract (docs/ARCHITECTURE.md → Platform contracts):
 *   export function makeSessionClock(now = () => Date.now())
 *     → { start(), stop(), minutesToday(profile), tick(profile) }
 *
 * Accumulates *played* milliseconds per local calendar day into
 * `profile.playedMsByDay['YYYY-MM-DD']`. This powers the honest stopping cue
 * ("You played N min today") on the end-of-run card — time is made visible,
 * never used to pressure (docs/DESIGN.md → Stopping cues).
 *
 * Model
 *   start()   begin counting (idempotent)
 *   stop()    pause counting (idempotent); time while stopped is never counted
 *   tick(p)   flush the time since the last flush into p.playedMsByDay and
 *             return the ms flushed. Call it before saving the profile.
 *   minutesToday(p)  whole minutes played today (rounded DOWN), including any
 *             not-yet-flushed running time. Pure: does not mutate `p`.
 *
 * Day keys come from the injected `now()` interpreted in the *local* time
 * zone, so unit tests can drive a fake clock. A running span that crosses
 * local midnight is split between the two days.
 *
 * Visibility: when a `document` exists we also pause while the page is
 * hidden and resume when it is shown again (only if we were running). The
 * controller may additionally call stop()/start()/tick() on visibilitychange;
 * both are idempotent so doubling up is harmless.
 */

const MS_PER_MINUTE = 60_000;

/**
 * Local-time 'YYYY-MM-DD' for a timestamp.
 * @param {number} ms  epoch milliseconds
 */
export function dayKey(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Epoch ms of the next local midnight strictly after `ms`. */
function nextMidnight(ms) {
  const d = new Date(ms);
  // Date handles month/year rollover and DST for us.
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
}

/**
 * @param {() => number} [now]  clock, defaults to Date.now
 * @param {object} [opts]
 * @param {Document|null} [opts.doc]  document to watch for visibilitychange
 *        (defaults to globalThis.document; pass null to disable)
 */
export function makeSessionClock(now = () => Date.now(), opts = {}) {
  /** Timestamp of the last flush while running; null when stopped. */
  let mark = null;
  /** True while the page is hidden and we auto-paused a running clock. */
  let pausedByVisibility = false;

  /** Ensure the profile has a playedMsByDay map and return it. */
  function bucket(profile) {
    if (!profile || typeof profile !== 'object') return null;
    if (!profile.playedMsByDay || typeof profile.playedMsByDay !== 'object') {
      profile.playedMsByDay = {};
    }
    return profile.playedMsByDay;
  }

  /**
   * Split the span [from, to) by local midnight into { dayKey: ms } parts.
   * Returns an array of [key, ms] pairs (usually one).
   */
  function splitByDay(from, to) {
    const parts = [];
    let cursor = from;
    // Guard against clocks that run backwards (NTP adjustments): count 0.
    while (cursor < to) {
      const boundary = Math.min(nextMidnight(cursor), to);
      parts.push([dayKey(cursor), boundary - cursor]);
      cursor = boundary;
    }
    return parts;
  }

  /** Add ms to the profile without touching `mark`. */
  function credit(profile, from, to) {
    const map = bucket(profile);
    let total = 0;
    for (const [key, ms] of splitByDay(from, to)) {
      map[key] = (Number(map[key]) || 0) + ms;
      total += ms;
    }
    return total;
  }

  const clock = {
    /** Begin counting. No-op when already running. */
    start() {
      if (mark !== null) return;
      mark = now();
      pausedByVisibility = false;
    },

    /**
     * Pause counting. Unflushed time is remembered in `pending` so the next
     * tick() still credits it — stopping never loses time.
     */
    stop() {
      if (mark === null) return;
      const t = now();
      if (t > mark) pending.push([mark, t]);
      mark = null;
      pausedByVisibility = false;
    },

    /** Whether the clock is currently counting. */
    get running() {
      return mark !== null;
    },

    /**
     * Flush accumulated time into `profile.playedMsByDay`.
     * @returns {number} milliseconds credited by this call
     */
    tick(profile) {
      if (!bucket(profile)) return 0; // also guarantees the map exists
      let total = 0;
      for (const [from, to] of pending) total += credit(profile, from, to);
      pending.length = 0;
      if (mark !== null) {
        const t = now();
        if (t > mark) total += credit(profile, mark, t);
        mark = Math.max(mark, t);
      }
      return total;
    },

    /**
     * Whole minutes played today (floor), including unflushed running time.
     * Does not mutate the profile.
     */
    minutesToday(profile) {
      const t = now();
      const today = dayKey(t);
      let ms = 0;
      const map = profile && profile.playedMsByDay;
      if (map && typeof map === 'object') ms += Number(map[today]) || 0;
      // Unflushed spans: only the part that falls on today counts.
      const spans = mark !== null ? [...pending, [mark, t]] : pending;
      for (const [from, to] of spans) {
        for (const [key, part] of splitByDay(from, to)) if (key === today) ms += part;
      }
      return Math.floor(ms / MS_PER_MINUTE);
    },

    /** Today's key per the injected clock (handy for Daily mode too). */
    todayKey() {
      return dayKey(now());
    },

    /**
     * React to document visibility. Exposed so the controller (or tests) can
     * call it directly; also wired automatically when a document exists.
     */
    onVisibilityChange(hidden) {
      if (hidden) {
        if (mark !== null) {
          clock.stop();
          pausedByVisibility = true;
        }
      } else if (pausedByVisibility) {
        clock.start();
      }
    },
  };

  /** Stopped-but-unflushed spans: [from, to] pairs awaiting tick(). */
  const pending = [];

  // Auto-pause while hidden, when running in a browser.
  const doc = 'doc' in opts ? opts.doc : globalThis.document;
  if (doc && typeof doc.addEventListener === 'function') {
    try {
      doc.addEventListener('visibilitychange', () => {
        clock.onVisibilityChange(doc.visibilityState === 'hidden');
      });
    } catch {
      /* non-DOM document stand-ins */
    }
  }

  return clock;
}
