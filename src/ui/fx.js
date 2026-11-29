/**
 * Bloom Run — effects layer: score pops, particle bursts, screen flash,
 * plus the audio/haptic triggers that go with them.
 *
 * Contract (docs/ARCHITECTURE.md → UI contracts):
 *   makeFx(layer, { audio, haptics, settings }) →
 *     { scorePop(x, y, text, big), burst(x, y, kind, count), flash() }
 *   All no-ops when `settings.reduceEffects` except `scorePop`. The OS
 *   `prefers-reduced-motion: reduce` preference is honoured the same way.
 *
 * `settings` is read live on every call (pass the same mutable object the
 * controller patches), so toggling Reduce effects takes effect immediately.
 * `audio` / `haptics` may be absent or partial: every call is guarded.
 *
 * Additive helpers (not in the contract, safe to ignore):
 *   sound(name, ...args)   call audio[name] if present (never throws)
 *   haptic(name)           call haptics[name] if present
 *   clear(ev, x, y)        full feedback for a `clear` event: pop + burst +
 *                          chord + haptic, Bloom variant when ev.bloom
 *   invalid()              soft tick (no haptic, per DESIGN.md)
 *   boardWon() / runWon() / runEnded() / tapUi()  audio+haptic combos
 *   setSettings(obj)       swap the settings object
 */

import { T, fmt } from './i18n.js';

const KIND_VARS = ['--kind-0', '--kind-1', '--kind-2', '--kind-3', '--kind-4', '--kind-5-solid'];

/** Inject the fx stylesheet once (kept here so fx.js is self-contained). */
function ensureStyles() {
  if (document.getElementById('fx-styles')) return;
  const style = document.createElement('style');
  style.id = 'fx-styles';
  style.textContent = `
    .fx-pop {
      position: fixed; left: 0; top: 0;
      transform: translate(-50%, -50%);
      font-weight: 800; font-size: 1.15rem; line-height: 1;
      color: var(--text); text-shadow: 0 1px 2px rgba(0,0,0,.45);
      font-variant-numeric: tabular-nums; white-space: nowrap;
      pointer-events: none; will-change: transform, opacity;
      animation: fx-pop-rise 700ms cubic-bezier(.2,.8,.2,1) forwards;
    }
    .fx-pop.big {
      font-size: 1.8rem; color: var(--accent-text, var(--accent));
      animation: fx-pop-rise-big 900ms cubic-bezier(.2,.8,.2,1) forwards;
    }
    .fx-pop .label { display:block; font-size:.7em; letter-spacing:.04em; opacity:.9; }
    .fx-pop .charms {
      display:block; font-size:.6em; font-weight:700; margin-top:3px; opacity:.95;
      color: var(--accent-text, var(--accent)); letter-spacing:.01em;
    }
    @keyframes fx-pop-rise {
      0%   { opacity: 0; transform: translate(-50%, -50%) scale(.7); }
      15%  { opacity: 1; transform: translate(-50%, -60%) scale(1.05); }
      100% { opacity: 0; transform: translate(-50%, -140%) scale(1); }
    }
    @keyframes fx-pop-rise-big {
      0%   { opacity: 0; transform: translate(-50%, -50%) scale(.6); }
      18%  { opacity: 1; transform: translate(-50%, -62%) scale(1.15); }
      100% { opacity: 0; transform: translate(-50%, -150%) scale(1); }
    }
    .fx-particle {
      position: fixed; left: 0; top: 0; width: 8px; height: 8px;
      border-radius: 50%; pointer-events: none; will-change: transform, opacity;
      transform: translate(-50%, -50%);
      animation: fx-particle var(--life, 600ms) cubic-bezier(.1,.7,.3,1) forwards;
    }
    @keyframes fx-particle {
      0%   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(.3); }
    }
    .fx-flash {
      position: fixed; inset: 0; pointer-events: none;
      background: var(--accent); opacity: 0;
      animation: fx-flash 320ms ease-out forwards;
    }
    @keyframes fx-flash { 0% { opacity: .22; } 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .fx-pop, .fx-pop.big { animation-duration: 450ms; }
      .fx-particle { animation-duration: 300ms !important; }
    }
  `;
  document.head.appendChild(style);
}

export function makeFx(layer, deps = {}) {
  let { audio = null, haptics = null, settings = {} } = deps;
  ensureStyles();

  /** In-app toggle OR the OS reduced-motion preference (read live). */
  const reduced = () => {
    if (settings && settings.reduceEffects) return true;
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  };

  /** Call a method on a dep object if it exists; swallow any error. */
  function callSafe(obj, name, ...args) {
    try {
      if (obj && typeof obj[name] === 'function') return obj[name](...args);
    } catch {
      /* platform layer errors must never break the game */
    }
    return undefined;
  }
  const sound = (name, ...args) => callSafe(audio, name, ...args);
  const haptic = (name, ...args) => callSafe(haptics, name, ...args);

  /** Remove an element after its animation (with a timeout fallback). */
  function autoRemove(el, ms) {
    let done = false;
    const kill = () => { if (!done) { done = true; el.remove(); } };
    el.addEventListener('animationend', kill, { once: true });
    setTimeout(kill, ms + 100);
  }

  /** Cap the number of simultaneous particles so low-end phones stay smooth. */
  function trimParticles(max = 120) {
    const ps = layer.querySelectorAll('.fx-particle');
    for (let i = 0; i < ps.length - max; i++) ps[i].remove();
  }

  // --------------------------------------------------------------------
  // Contract methods
  // --------------------------------------------------------------------

  /**
   * Floating score text at client (x, y). `big` is the Bloom variant:
   * larger, accent-coloured, with a "Bloom!" label. Always shown, even
   * under reduce-effects (DESIGN.md keeps score pops on).
   */
  function scorePop(x, y, text, big = false, sub = null) {
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'fx-pop' + (big ? ' big' : '');
    // Keep pops inside the viewport so edge taps still read.
    const pad = 24;
    const cx = Math.max(pad, Math.min(window.innerWidth - pad, x));
    const cy = Math.max(pad + 10, Math.min(window.innerHeight - pad, y));
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    if (big) {
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = T.hud.bloom;
      el.appendChild(label);
    }
    el.appendChild(document.createTextNode(String(text)));
    if (sub) {
      const line = document.createElement('span');
      line.className = 'charms';
      line.textContent = sub;
      el.appendChild(line);
    }
    layer.appendChild(el);
    autoRemove(el, big ? 900 : 700);
  }

  /** Trim a float multiplier for display: 2 → "2", 1.5 → "1.5", 1.75 → "1.75". */
  const fmtNum = (n) => String(Math.round(n * 100) / 100);

  /**
   * "Sunlight ×2 · Hive +60 · +1": the charms that applied to a clear, up to
   * two names, then a count of the rest (docs/FIRST_RUN_UX.md §5).
   */
  function breakdownText(breakdown) {
    if (!Array.isArray(breakdown) || breakdown.length === 0) return null;
    const parts = breakdown.slice(0, 2).map((b) => (
      typeof b.mult === 'number'
        ? fmt(T.hud.popMult, { name: b.label, mult: fmtNum(b.mult) })
        : fmt(T.hud.popAdd, { name: b.label, add: fmtNum(b.add) })
    ));
    if (breakdown.length > 2) parts.push(fmt(T.hud.popMore, { n: breakdown.length - 2 }));
    return parts.join(T.hud.popSep);
  }

  /**
   * Radial burst of DOM particles coloured by flower kind (0–5).
   * No-op under reduce-effects.
   */
  function burst(x, y, kind = 0, count = 12) {
    if (!layer || reduced()) return;
    const colorVar = KIND_VARS[kind] || '--text';
    const n = Math.max(1, Math.min(60, count | 0));
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'fx-particle';
      const angle = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const dist = 28 + Math.random() * 46 + (n > 20 ? 20 : 0);
      const size = 5 + Math.random() * 6;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.background = `var(${colorVar})`;
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist + 18}px`); // slight gravity
      p.style.setProperty('--life', `${480 + Math.random() * 260}ms`);
      if (Math.random() < 0.3) p.style.borderRadius = '2px'; // a few petals
      autoRemove(p, 800);
      frag.appendChild(p);
    }
    layer.appendChild(frag);
    trimParticles();
  }

  /**
   * Remove any score pops still fading. Called before a card is shown so the
   * last clear's "+180 / Sunlight ×2" never ghosts across the card text
   * (#fx stacks above #screens). Particles and the flash are left alone.
   */
  function clearPops() {
    if (!layer) return;
    for (const el of layer.querySelectorAll('.fx-pop')) el.remove();
  }

  /** Brief full-screen accent flash (board won, Full Bloom). No-op under reduce-effects. */
  function flash() {
    if (!layer || reduced()) return;
    const el = document.createElement('div');
    el.className = 'fx-flash';
    layer.appendChild(el);
    autoRemove(el, 320);
  }

  // --------------------------------------------------------------------
  // Additive convenience combos (pop + particles + audio + haptics)
  // --------------------------------------------------------------------

  /**
   * Full feedback for an engine `clear` event at client (x, y).
   *   ev: { points, k, kind, bloom, breakdown }
   * Bloom: big pop, bigger burst, chime, 10-30-10 haptic (haptics.bloom()).
   * When charms applied, the pop carries a smaller second line naming them.
   */
  function clear(ev, x, y) {
    const big = !!(ev && ev.bloom);
    scorePop(x, y, `+${ev && ev.points != null ? ev.points : ''}`, big, breakdownText(ev && ev.breakdown));
    const kind = ev && ev.kind != null ? ev.kind : 0;
    const k = ev && ev.k ? ev.k : 2;
    burst(x, y, kind, big ? 26 : 8 + k * 2);
    if (big) {
      sound('bloom');
      haptic('bloom');
    } else {
      sound('clear', k);
      haptic('tap');
    }
  }

  /** Invalid tap: soft tick, no haptic (DESIGN.md). */
  function invalid() {
    sound('invalid');
  }

  function boardWon() {
    flash();
    sound('boardWon');
    haptic('win');
  }

  function runWon(x = window.innerWidth / 2, y = window.innerHeight / 3) {
    flash();
    // Confetti: one burst per kind, fanned out.
    for (let kind = 0; kind < 6; kind++) {
      burst(x + (kind - 2.5) * 36, y + (kind % 2) * 30, kind, 14);
    }
    sound('runWon');
    haptic('win');
  }

  function runEnded() {
    sound('runEnded');
  }

  function tapUi() {
    sound('tapUi');
  }

  function setSettings(s) {
    settings = s || {};
  }

  return {
    scorePop,
    burst,
    flash,
    clearPops,
    // additive
    sound,
    haptic,
    clear,
    breakdownText,
    invalid,
    boardWon,
    runWon,
    runEnded,
    tapUi,
    setSettings,
  };
}
