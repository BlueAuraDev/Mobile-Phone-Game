/**
 * Bloom Run — synthesised audio (platform layer).
 *
 * Contract (docs/ARCHITECTURE.md → Platform contracts):
 *   export function makeAudio() →
 *     { enabled, setEnabled(b), clear(k), bloom(), invalid(), boardWon(),
 *       runWon(), runEnded(), tapUi(), zenChord(k) }
 *
 * Design notes
 *   - WebAudio only, no samples, no network. Everything is a handful of
 *     oscillators with gain envelopes, so there is nothing to load and the
 *     first sound plays the instant the player taps.
 *   - The AudioContext is created lazily on the first *sound call*, which in
 *     the game always happens inside a user gesture (pointerdown / click).
 *     Autoplay policy: if the context is not `running` (suspended, or iOS's
 *     `interrupted` after a call / app switch) we call resume() on every
 *     sound until it is, and again when the tab becomes visible.
 *   - Pitch rises with group size: clear(k) walks up a major pentatonic
 *     scale (never dissonant, whatever k is). Bloom is a quick arpeggio on
 *     the same scale. Invalid taps get a soft low tick, not a buzzer.
 *     runEnded() is a gentle descending pair — no "sad trombone".
 *   - Every method is safe when disabled, when WebAudio is unsupported, or
 *     when the context cannot be created: they just return.
 *   - A master gain with a soft ceiling keeps overlapping sounds pleasant.
 */

/** C major pentatonic across ~3 octaves: index 0 = C4 (261.63 Hz). */
const PENTA = [
  261.63, 293.66, 329.63, 392.0, 440.0, // C4 D4 E4 G4 A4
  523.25, 587.33, 659.25, 783.99, 880.0, // C5 D5 E5 G5 A5
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0, // C6 ...
];

/** Pick a pentatonic note by index, clamped to the table. */
function note(i) {
  return PENTA[Math.max(0, Math.min(PENTA.length - 1, i | 0))];
}

/**
 * @param {object} [opts]
 * @param {() => AudioContext} [opts.createContext]  injectable factory (tests)
 * @param {number} [opts.volume]  master volume 0..1 (default 0.6)
 */
export function makeAudio(opts = {}) {
  let enabled = true;
  /** @type {AudioContext|null} */
  let ctx = null;
  /** @type {GainNode|null} */
  let master = null;
  /** Set once creation has failed so we stop retrying every tap. */
  let unsupported = false;
  const volume = typeof opts.volume === 'number' ? opts.volume : 0.6;

  /** Find a constructor for AudioContext (webkit prefix for old iOS). */
  function contextFactory() {
    if (typeof opts.createContext === 'function') return opts.createContext;
    const g = globalThis;
    const Ctor = g.AudioContext || g.webkitAudioContext;
    return Ctor ? () => new Ctor() : null;
  }

  /**
   * Lazily create (and resume) the context. Returns null when audio cannot
   * be used right now. Never throws.
   */
  function ready() {
    if (!enabled || unsupported) return null;
    if (!ctx) {
      const make = contextFactory();
      if (!make) {
        unsupported = true;
        return null;
      }
      try {
        ctx = make();
        master = ctx.createGain();
        master.gain.value = volume;
        // A gentle compressor stops stacked chords from clipping.
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -12;
          comp.ratio.value = 4;
          master.connect(comp);
          comp.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }
      } catch {
        ctx = null;
        master = null;
        unsupported = true;
        return null;
      }
    }
    // Anything but 'running' gets a resume(): 'suspended' (autoplay policy)
    // and WebKit's non-standard 'interrupted' (a call, Siri, screen lock or
    // app switch took the audio session). Fire-and-forget: the current sound
    // may be lost if the gesture has already ended, but the next one plays.
    if (ctx.state !== 'running' && ctx.state !== 'closed' && typeof ctx.resume === 'function') {
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        /* ignore */
      }
    }
    return ctx;
  }

  /**
   * Play one enveloped tone.
   * @param {object} t
   * @param {number} t.freq       Hz
   * @param {number} [t.at]       start offset in seconds from now
   * @param {number} [t.dur]      total duration (s)
   * @param {number} [t.gain]     peak gain 0..1
   * @param {OscillatorType} [t.type]
   * @param {number} [t.attack]   seconds
   * @param {number} [t.glide]    optional end frequency for a pitch slide
   */
  function tone({ freq, at = 0, dur = 0.15, gain = 0.25, type = 'sine', attack = 0.005, glide }) {
    const c = ready();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + at;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
      // ADSR-lite: quick attack, exponential release to near silence.
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          /* ignore */
        }
      };
    } catch {
      /* a failing node must never break gameplay */
    }
  }

  /** A soft two-voice "pluck": root + octave, triangle for warmth. */
  function pluck(freq, at = 0, gain = 0.22, dur = 0.16) {
    tone({ freq, at, dur, gain, type: 'triangle' });
    tone({ freq: freq * 2, at, dur: dur * 0.7, gain: gain * 0.35, type: 'sine' });
  }

  // Coming back to the tab after an interruption: nudge the context awake
  // so the first tap after returning is not silent. Errors swallowed.
  try {
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && ctx && enabled) ready();
      });
    }
  } catch {
    /* ignore */
  }

  const api = {
    get enabled() {
      return enabled;
    },
    set enabled(b) {
      api.setEnabled(b);
    },

    /**
     * Toggle sound. Enabling never creates the AudioContext (that happens
     * lazily inside the first sound call, always within a user gesture, as
     * the contract requires); it only resumes an existing suspended one.
     */
    setEnabled(b) {
      enabled = !!b;
      if (enabled) {
        if (ctx) ready(); // resume if suspended; no-op otherwise
      } else if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
        try {
          const p = ctx.suspend();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          /* ignore */
        }
      }
    },

    /**
     * Successful clear of k tiles. Pitch rises with k along the pentatonic
     * scale; bigger groups also add a soft fifth so they feel fuller.
     */
    clear(k = 2) {
      const i = Math.max(0, (k | 0) - 2); // k=2 → C4, k=3 → D4, ...
      pluck(note(i), 0, 0.22);
      if (k >= 4) tone({ freq: note(i + 3), at: 0.02, dur: 0.14, gain: 0.08, type: 'sine' });
    },

    /** Bloom (6+): a quick rising arpeggio with a shimmer on top. */
    bloom() {
      const steps = [5, 7, 9, 10]; // C5 E5 A5 C6
      steps.forEach((n, j) => pluck(note(n), j * 0.055, 0.2, 0.22));
      tone({ freq: note(12), at: 0.22, dur: 0.35, gain: 0.07, type: 'sine', attack: 0.03 });
    },

    /** Invalid tap: a soft, low, very short tick. No harshness, no haptic. */
    invalid() {
      tone({ freq: 160, dur: 0.07, gain: 0.08, type: 'sine', glide: 120 });
    },

    /** Board won: three ascending bell notes. */
    boardWon() {
      [5, 8, 10].forEach((n, j) => pluck(note(n), j * 0.09, 0.22, 0.28));
    },

    /** Full Bloom / run won: a longer, brighter chime with a held top note. */
    runWon() {
      [5, 7, 8, 10, 12].forEach((n, j) => pluck(note(n), j * 0.1, 0.22, 0.3));
      tone({ freq: note(14), at: 0.5, dur: 0.9, gain: 0.1, type: 'sine', attack: 0.05 });
      tone({ freq: note(10), at: 0.5, dur: 0.9, gain: 0.08, type: 'triangle', attack: 0.05 });
    },

    /** Season ended: a gentle descending pair (E4 → C4). Calm, not sad. */
    runEnded() {
      tone({ freq: note(2), dur: 0.35, gain: 0.16, type: 'sine', attack: 0.02 });
      tone({ freq: note(0), at: 0.28, dur: 0.5, gain: 0.14, type: 'sine', attack: 0.03 });
    },

    /** UI button press: a tiny neutral tick. */
    tapUi() {
      tone({ freq: 660, dur: 0.035, gain: 0.05, type: 'sine' });
    },

    /** Star earned on the win card. Pitch rises with the star index. */
    star(n = 1) {
      pluck(note(6 + n * 2), 0, 0.2, 0.22);
    },

    /** Soft map / menu whoosh. */
    whoosh() {
      tone({ freq: 420, dur: 0.12, gain: 0.05, type: 'sine', glide: 620 });
    },

    /** Blocker chip: a short woody knock. */
    chip() {
      tone({ freq: 180, dur: 0.08, gain: 0.1, type: 'triangle', glide: 140 });
    },

    /**
     * Zen Garden: a soft pad chord rooted on pentatonic degree k, slow
     * attack and release so overlapping taps blur into an ambient wash.
     */
    zenChord(k = 2) {
      const root = Math.max(0, (k | 0) - 2) % 5; // stay in the low octave
      const voices = [root, root + 2, root + 4]; // e.g. C E A / D G C
      voices.forEach((n, j) => {
        tone({ freq: note(n), at: j * 0.03, dur: 1.4, gain: 0.07, type: 'sine', attack: 0.25 });
        tone({ freq: note(n) / 2, at: j * 0.03, dur: 1.6, gain: 0.035, type: 'triangle', attack: 0.3 });
      });
    },
  };

  return api;
}
