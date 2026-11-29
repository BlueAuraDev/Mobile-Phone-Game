/**
 * Bloom Run — board view (DOM grid, animations, pointer handling).
 *
 * Contract (docs/ARCHITECTURE.md → UI contracts):
 *   mountBoard(root, { onTap }) →
 *     { render(grid, opts), animateClear(indices, at), animateFall(fallEvent),
 *       shake(index), pulse(index|null), setHint(index|null), setReduceEffects(b) }
 *
 * Tiles are `<button class="tile kind-N" data-i>` with an inner glyph span.
 * The 42 buttons are created once and reused: `render()` only updates the
 * class / glyph of tiles whose kind changed, so DOM churn stays minimal.
 *
 * Animation model (all CSS transitions, see styles/board.css):
 *   - animateClear(indices, at): adds `.clearing` (scale+fade 180 ms) and
 *     resolves after the transition. Tiles stay invisible until the next
 *     `render()` paints the post-collapse grid.
 *   - animateFall(fallEvent[, grid]): expects the post-collapse grid to be
 *     rendered already (or passed as 2nd arg). For each `{from,to}` move and
 *     each spawned index, the tile is placed at its origin offset with
 *     `--from-dy` (no transition), then next frame transitions to 0.
 *     Spawned tiles drop in from above the first row. Resolves after 220 ms.
 *   - shake(i): 2 px wiggle for an invalid tap (no-op under reduce-effects or
 *     the OS prefers-reduced-motion setting).
 *   - pulse(i|indices|null): breathing highlight for onboarding (a whole
 *     group when given an array); null stops it.
 *   - setHint(i|null): Lantern ring; null clears it.
 *
 * Pointer handling: `pointerdown` for instant response. Only the primary
 * pointer is honoured (multi-touch ignored). onTap receives
 * `(index, { x, y })` where x/y are client coordinates for score pops.
 * Animations do NOT swallow taps: the controller decides what a tap during
 * an animation means (it buffers and remaps it), so nothing is dropped
 * silently. `setLocked(true)` / `render(grid, { locked })` remain available
 * for a caller that does want a hard lock.
 *
 * Accessibility: tiles are plain labelled buttons inside a `role=group`
 * (ARIA `gridcell` would need `row` parents and would override the native
 * button semantics).
 *
 * Extra (not in the contract, additive): `mountHud(appRoot, opts)` wires
 * the status bar / charm slots / toast in index.html so main.js can call
 * `hud.update(state)` instead of touching the DOM. See bottom of file.
 */

import { T, fmt, plural } from './i18n.js';

export const COLS = 6;
export const ROWS = 7;
export const WILD = 5;
export const EMPTY = -1;

/** Glyph per kind id — unique shape so colour is never the only cue. */
export const GLYPHS = ['●', '▲', '■', '◆', '✚', '✦'];

/** Flower names per kind id, for accessibility labels. */
const FLOWER_NAMES = T.charmBook.flowers;

/** Read a transition duration token from CSS so JS waits match the stylesheet. */
function cssMs(name, fallback) {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!raw) return fallback;
    if (raw.endsWith('ms')) return parseFloat(raw);
    if (raw.endsWith('s')) return parseFloat(raw) * 1000;
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

/**
 * Normalise a grid argument: accepts the engine's `{cols, rows, cells}`
 * object or a bare cells array.
 */
function cellsOf(grid) {
  if (!grid) return null;
  if (Array.isArray(grid) || ArrayBuffer.isView(grid)) return grid;
  return grid.cells || null;
}

export function mountBoard(root, { onTap } = {}) {
  if (!root) throw new Error('mountBoard: root element required');

  // ----- Build the 42 tiles once -----------------------------------------
  const gridEl = document.createElement('div');
  gridEl.className = 'grid';
  gridEl.setAttribute('role', 'group');
  gridEl.setAttribute('aria-label', T.a11y.board);

  const tiles = new Array(COLS * ROWS);
  const kinds = new Array(COLS * ROWS).fill(EMPTY); // last rendered kinds
  for (let i = 0; i < COLS * ROWS; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile kind-empty';
    b.dataset.i = String(i);
    b.dataset.testid = `tile-${i}`;
    const g = document.createElement('span');
    g.className = 'glyph';
    g.setAttribute('aria-hidden', 'true');
    b.appendChild(g);
    tiles[i] = b;
    gridEl.appendChild(b);
  }
  root.appendChild(gridEl);

  let reduceEffects = false;
  /** Set of pulsing indices (onboarding group). */
  let pulsing = new Set();
  let hinted = null;
  let locked = false; // hard input lock, only when the caller asks for one (setLocked / render opts)

  /** OS-level reduced motion preference (re-read on each call so changes apply live). */
  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  }

  // ----- Pointer handling -------------------------------------------------
  gridEl.addEventListener('pointerdown', (ev) => {
    if (ev.isPrimary === false) return;          // ignore secondary touches
    if (ev.button != null && ev.button > 0) return; // right/middle click
    const btn = ev.target.closest('.tile');
    if (!btn || !gridEl.contains(btn)) return;
    const i = Number(btn.dataset.i);
    if (!Number.isInteger(i) || kinds[i] === EMPTY) return;
    if (locked) return;
    ev.preventDefault();
    if (typeof onTap === 'function') onTap(i, { x: ev.clientX, y: ev.clientY, event: ev });
  }, { passive: false });

  // Prevent the synthetic click/ghost events and context menus on long press.
  gridEl.addEventListener('contextmenu', (e) => e.preventDefault());
  gridEl.addEventListener('click', (e) => e.preventDefault());

  // ----- Rendering --------------------------------------------------------
  function paintTile(i, kind) {
    const b = tiles[i];
    const g = b.firstElementChild;
    b.className = `tile ${kind === EMPTY ? 'kind-empty' : `kind-${kind}`}`;
    b.style.removeProperty('--from-dy');
    if (kind === EMPTY) {
      g.textContent = '';
      b.removeAttribute('aria-label');
      b.disabled = true;
    } else {
      g.textContent = GLYPHS[kind] || '';
      b.disabled = false;
      b.setAttribute('aria-label', fmt(T.a11y.tile, {
        flower: FLOWER_NAMES[kind] || '',
        row: Math.floor(i / COLS) + 1,
        col: (i % COLS) + 1,
      }));
    }
    kinds[i] = kind;
    // Re-apply persistent decorations.
    if (pulsing.has(i)) b.classList.add('pulse');
    if (hinted === i) b.classList.add('hint');
  }

  /**
   * render(grid, opts)
   *   grid: {cells} or array of 42 kinds.
   *   opts.force   repaint every tile even if unchanged (e.g. palette swap)
   *   opts.locked  when true, taps are ignored (during animations)
   */
  function render(grid, opts = {}) {
    const cells = cellsOf(grid);
    if (!cells) return;
    if (typeof opts.locked === 'boolean') locked = opts.locked;
    for (let i = 0; i < COLS * ROWS; i++) {
      const k = cells[i] == null ? EMPTY : cells[i];
      const b = tiles[i];
      // A tile that was mid-clear must be repainted even if kind matches.
      const dirty = opts.force || k !== kinds[i] || b.classList.contains('clearing') ||
        b.classList.contains('falling') || b.classList.contains('falling-prep');
      if (dirty) paintTile(i, k);
    }
  }

  /** Pixel distance between two rows (tile size + gap). */
  function rowPitch() {
    const a = tiles[0].getBoundingClientRect();
    const b = tiles[COLS].getBoundingClientRect();
    const pitch = b.top - a.top;
    return pitch > 0 ? pitch : a.height + 6;
  }

  /** Scale + fade the cleared tiles. `at` is the tapped index (origin of the pop). */
  async function animateClear(indices = [], at = null) {
    const ms = cssMs('--t-clear', 180);
    for (const i of indices) {
      const b = tiles[i];
      if (!b) continue;
      b.classList.remove('pulse', 'hint', 'shake');
      // The tapped tile goes a hair later so the group reads as rippling out.
      if (i === at) b.style.transitionDelay = '20ms';
      b.classList.add('clearing');
    }
    await wait(ms + 30);
    for (const i of indices) {
      const b = tiles[i];
      if (b) b.style.transitionDelay = '';
    }
    // Keep them hidden: mark as empty so a tap on the hole is ignored until
    // render() — unless a render() during the wait already repainted the tile
    // (a new run started mid-animation), in which case it is live again.
    for (const i of indices) {
      const b = tiles[i];
      if (b && b.classList.contains('clearing')) kinds[i] = EMPTY;
    }
  }

  /**
   * Animate the gravity step. Call `render(newGrid)` first (same tick), or
   * pass the new grid as the second argument.
   *   fallEvent: { moves: [{from, to}], spawned: [indices] }
   */
  async function animateFall(fallEvent, grid = null) {
    if (grid) render(grid);
    const ms = cssMs('--t-fall', 220);
    const pitch = rowPitch();
    const moves = (fallEvent && fallEvent.moves) || [];
    const spawned = (fallEvent && fallEvent.spawned) || [];
    const movers = [];

    for (const { from, to } of moves) {
      const b = tiles[to];
      if (!b || from === to) continue;
      const dy = (Math.floor(from / COLS) - Math.floor(to / COLS)) * pitch;
      b.style.setProperty('--from-dy', `${dy}px`);
      b.classList.add('falling-prep');
      movers.push(b);
    }
    for (const i of spawned) {
      const b = tiles[i];
      if (!b) continue;
      // Spawned tiles drop in from just above the first row, staggered per row
      // so a column of new tiles arrives as a stream rather than a block.
      const row = Math.floor(i / COLS);
      const dy = -(row + 1) * pitch;
      b.style.setProperty('--from-dy', `${dy}px`);
      b.classList.add('falling-prep');
      movers.push(b);
    }

    if (movers.length === 0) return;

    // Flush the pre-positioned layout, then switch to the transitioning class.
    void gridEl.offsetHeight;
    await nextFrame();
    for (const b of movers) {
      b.classList.remove('falling-prep');
      b.classList.add('falling');
    }
    await wait(ms + 30);
    for (const b of movers) {
      b.classList.remove('falling');
      b.style.removeProperty('--from-dy');
    }
  }

  /** Invalid tap feedback: 2 px wiggle. Suppressed under reduce-effects / OS reduced motion. */
  function shake(index) {
    const b = tiles[index];
    if (!b || reduceEffects || prefersReducedMotion()) return;
    b.classList.remove('shake');
    void b.offsetWidth; // restart the keyframe animation
    b.classList.add('shake');
    const ms = cssMs('--t-shake', 150);
    setTimeout(() => b.classList.remove('shake'), ms + 20);
  }

  /** Onboarding breathing: one index, an array of indices (a group), or null to stop. */
  function pulse(index) {
    for (const i of pulsing) if (tiles[i]) tiles[i].classList.remove('pulse');
    const list = Array.isArray(index) ? index : Number.isInteger(index) ? [index] : [];
    pulsing = new Set(list.filter((i) => Number.isInteger(i) && tiles[i]));
    for (const i of pulsing) tiles[i].classList.add('pulse');
  }

  /** Lantern hint ring. Pass null to clear. */
  function setHint(index) {
    if (hinted != null && tiles[hinted]) tiles[hinted].classList.remove('hint');
    hinted = Number.isInteger(index) ? index : null;
    if (hinted != null && tiles[hinted]) tiles[hinted].classList.add('hint');
  }

  function setReduceEffects(b) {
    reduceEffects = !!b;
    gridEl.classList.toggle('reduce-effects', reduceEffects);
  }

  /** Lock/unlock input explicitly (optional helper for the controller). */
  function setLocked(b) {
    locked = !!b;
  }

  /** Client-rect centre of a tile — handy for fx bursts when no pointer event exists. */
  function tileCenter(index) {
    const b = tiles[index];
    if (!b) return { x: 0, y: 0 };
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  return {
    render,
    animateClear,
    animateFall,
    shake,
    pulse,
    setHint,
    setReduceEffects,
    // additive helpers
    setLocked,
    tileCenter,
    element: gridEl,
  };
}

/* ======================================================================
 * HUD helper (additive, not part of the contract).
 *
 * mountHud(appRoot, { charmById }) →
 *   { update(view), toast(text|null, ms?), flashWon(), highlightGoal(), bumpSlots(ids) }
 *   view: { boardIndex, moves, score, target, charms:[ids|{glyph,name}],
 *           mode: 'season'|'daily'|'zen', gentle?:boolean }
 *   highlightGoal()  pulses the target bar + moves label once (coach beat 2)
 *   bumpSlots(ids)   300 ms bump on the slots holding those charms (a charm fired)
 * Uses the element ids declared in index.html.
 * ==================================================================== */
export function mountHud(appRoot = document, { charmById } = {}) {
  const q = (sel) => (appRoot.querySelector ? appRoot.querySelector(sel) : document.querySelector(sel));
  const boardLabel = q('#board-label');
  const movesLabel = q('#moves-label');
  const scoreLabel = q('#score-label');
  const targetBar = q('#target-bar');
  const targetFill = q('#target-fill');
  const targetCaption = q('#target-caption');
  const targetWrap = targetBar ? targetBar.parentElement : null;
  const slotsRoot = q('#charms');
  const toastEl = q('#toast');
  const slots = slotsRoot ? Array.from(slotsRoot.querySelectorAll('.charm-slot')) : [];
  let lastCharmIds = [];
  let toastTimer = null;

  function resolveCharm(c) {
    if (c && typeof c === 'object') return c;
    if (typeof charmById === 'function') return charmById(c) || { id: c, glyph: '?', name: String(c) };
    return { id: c, glyph: '?', name: String(c) };
  }

  function update(view = {}) {
    const { boardIndex = 0, moves = 10, score = 0, target = 300, charms = [], mode = 'season', gentle = false } = view;
    const zen = mode === 'zen' || !Number.isFinite(target);
    // Zen has no target and no charms: hide the bar and slots (layout kept).
    const app = appRoot.getElementById ? appRoot.getElementById('app') : null;
    if (app) app.classList.toggle('mode-zen', zen);

    if (boardLabel) {
      boardLabel.textContent = zen
        ? T.hud.zenLabel
        : fmt(T.hud.board, { n: boardIndex + 1, total: 8 });
      if (gentle && !zen) {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = T.hud.gentleSoil;
        boardLabel.append(' ', tag);
      }
    }
    if (movesLabel) {
      movesLabel.textContent = zen ? T.hud.movesInfinite : plural(T.hud.move, T.hud.moves, moves);
      // Accent at ≤ 3 so the countdown reads as a resource before it is gone.
      movesLabel.classList.toggle('low', !zen && moves <= 3);
    }
    if (targetCaption) targetCaption.textContent = T.hud.targetCaption;
    if (scoreLabel) {
      scoreLabel.textContent = zen
        ? fmt(T.hud.scoreOnly, { score })
        : fmt(T.hud.scoreOf, { score, target });
    }
    if (targetFill) {
      const pct = zen ? 100 : Math.max(0, Math.min(100, (score / Math.max(1, target)) * 100));
      targetFill.style.width = `${pct}%`;
      if (targetBar) {
        targetBar.setAttribute('aria-valuenow', String(Math.round(pct)));
        targetBar.classList.toggle('won', !zen && score >= target);
      }
    }
    // Charm slots: glyphs for held charms, dashed empties otherwise.
    const ids = charms.map((c) => (typeof c === 'object' && c ? c.id : c));
    slots.forEach((slot, n) => {
      const c = charms[n];
      if (c == null) {
        slot.className = 'charm-slot';
        slot.textContent = '';
        slot.setAttribute('aria-label', T.hud.emptySlot);
        slot.title = '';
        delete slot.dataset.charm;
        if ('disabled' in slot) slot.disabled = true;
        return;
      }
      const charm = resolveCharm(c);
      slot.className = 'charm-slot filled';
      slot.textContent = charm.glyph || '✦';
      slot.dataset.charm = charm.id;
      // Tapping a filled slot opens the Charm Book (wired by the controller).
      slot.setAttribute('aria-label', `${fmt(T.hud.charmSlot, { name: charm.name || charm.id })}. ${charm.blurb || ''}`.trim());
      slot.title = charm.name || '';
      if ('disabled' in slot) slot.disabled = false;
      if (!lastCharmIds.includes(charm.id)) {
        slot.classList.add('just-added');
        setTimeout(() => slot.classList.remove('just-added'), 300);
      }
    });
    lastCharmIds = ids;
  }

  /** Show a one-line toast above the board; null hides it. */
  function toast(text, ms = 0) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    if (!text) {
      toastEl.classList.remove('show');
      return;
    }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    if (ms > 0) toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  /** Fill the bar gold when the board is won (the `won` class glows). */
  function flashWon() {
    if (targetBar) targetBar.classList.add('won');
  }

  /** Re-run a one-shot CSS animation class on an element. */
  function replay(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // restart the keyframes
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  /** Coach beat 2: pulse the target bar and the moves label once (1.2 s). */
  function highlightGoal() {
    replay(targetWrap, 'coach', 1300);
    replay(movesLabel, 'coach', 1300);
  }

  /** A charm fired: bump its slot for 300 ms. */
  function bumpSlots(ids) {
    const want = new Set((ids || []).map((c) => (typeof c === 'object' && c ? c.id : c)));
    for (const slot of slots) {
      if (slot.dataset.charm && want.has(slot.dataset.charm)) replay(slot, 'bump', 320);
    }
  }

  return { update, toast, flashWon, highlightGoal, bumpSlots };
}
