/**
 * Bloom Run — overlay screens.
 *
 * Contract (docs/ARCHITECTURE.md → UI contracts):
 *   mountScreens(root, deps) → { show(name, props), hide() }
 *   names: home | recap | draft | replace | boardWon | runEnd | settings |
 *          charmBook | zenPause
 *   All copy from i18n.js. Buttons ≥ 44 px. Primary actions at the bottom.
 *   Settings mutate `settings` via `deps.onSettings(patch)`.
 *
 * deps (all optional except where noted):
 *   onSettings(patch)       REQUIRED for the settings screen
 *   settings                live settings object (read when rendering settings)
 *   charmById(id)           engine lookup; falls back to deps.charms.find
 *   charms                  CHARMS array (for the charm book)
 *   unlocks                 UNLOCKS array (palette thresholds); has a fallback
 *   onUiTap()               called on every button press (for audio.tapUi)
 *   onNavigate(name, props) optional observer, called on every show()
 *   applyScore(ctx, charms) engine scorer; lets draft cards show a computed
 *                           example line ("A group of 4 poppies: 160 → 320")
 *
 * Screen props — each screen takes its data plus callbacks (all optional,
 * a missing callback simply does nothing):
 *   home      { lifetimeSeeds, dailyBest?:{date,seeds}, today?:'YYYY-MM-DD',
 *               resume?:{mode,boardIndex,moves,seeds}, onContinue,
 *               onSeason, onDaily, onZen, onCharmBook, onSettings }
 *             `resume` (a live run exists) adds a primary Continue button and
 *             relabels Season as "start fresh", so Home never hides a run.
 *   recap     { boardIndex, charms:[ids], moves, score, target, mode,
 *               onContinue, onFresh }
 *   draft     { options:[ids], onPick(id), onSkip }   (firstVisit is ignored:
 *               the explanatory sub-line is always shown)
 *   replace   { held:[ids], incoming:id, onReplace(outId, inId), onSkip }
 *   boardWon  { boardIndex, seedsEarned, leftoverMoves, fullBloom, firstTime,
 *               hasDraft, onNext }  — explicit primary button, no tap-anywhere
 *               (onDismiss is accepted as an alias of onNext)
 *   runEnd    { won, mode, seeds, bestGroup, boardsCleared, unlocks:[{type,id}],
 *               nextUnlockIn?, minutesToday, gentleNext, boardIndex?, target?,
 *               score?, onReplant, onHome }
 *   settings  { settings?, lifetimeSeeds, unlockedPalettes:[ids], hapticsSupported?,
 *               onBack, onReset }
 *   charmBook { unlockedCharmIds:[ids], heldCharmIds?:[ids], scrollTo?:id, onBack }
 *   zenPause  { mode?, minutesToday?, onResume, onHome, onSettings, onCharmBook? }
 *
 * While a screen is open the game shell (#app) is made `inert` + aria-hidden
 * so focus and screen readers cannot wander onto the board behind a dialog.
 * Engines without `inert` get pointer-events: none (CSS on [aria-hidden]) and
 * tabindex=-1 on the shell's buttons instead.
 *
 * Input grace: a freshly shown screen ignores pointer input for SETTLE_MS
 * (class `settling`, pointer-events: none) so the second half of a double-tap
 * on the previous screen cannot press a button the player has not seen yet.
 *
 * `show()` replaces whatever screen is visible. `hide()` closes the overlay.
 * Charm ids are resolved to objects through deps.charmById, so engine data
 * stays the single source of truth for names/glyphs/blurbs.
 */

import { T, fmt, plural } from './i18n.js';
import { GLYPHS } from './board.js';
import { boardClearSeeds } from '../engine/run.js';

const BOARDS = 8;
const TOTAL_CHARMS = 24;
const PALETTE_IDS = ['meadow', 'dusk', 'tidepool', 'night'];
/** The engine's unlock table calls the last palette 'night-garden'; the UI id is 'night'. */
const PALETTE_ALIASES = { 'night-garden': 'night' };
const canonPalette = (id) => PALETTE_ALIASES[id] || id;
/** Fallback thresholds if deps.unlocks is not supplied (mirrors DESIGN.md). */
const PALETTE_SEEDS_FALLBACK = { meadow: 0, dusk: 700, tidepool: 1800, night: 3500 };
/** Pointer-input grace after a screen appears (see header). */
const SETTLE_MS = 300;
/** data-testid per settings toggle (tests/e2e/smoke.mjs contract). */
const TOGGLE_TESTIDS = { sound: 'toggle-sound', haptics: 'toggle-haptics', reduceEffects: 'toggle-reduce', largeText: 'toggle-large' };

// ---------------------------------------------------------------------------
// Tiny DOM helpers
// ---------------------------------------------------------------------------
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const noop = () => {};
const call = (fn, ...args) => (typeof fn === 'function' ? fn(...args) : undefined);

export function mountScreens(root, deps = {}) {
  if (!root) throw new Error('mountScreens: root element required');
  root.classList.add('screens-root');

  let current = null; // { name, el }

  // ----- charm / unlock lookups -------------------------------------------
  function charmById(id) {
    if (id && typeof id === 'object') return id; // already a charm object
    let c = null;
    if (typeof deps.charmById === 'function') c = deps.charmById(id);
    if (!c && Array.isArray(deps.charms)) c = deps.charms.find((x) => x.id === id);
    return c || { id, name: String(id), glyph: '✦', blurb: '', rarity: 'common', unlockSeeds: 0 };
  }

  function allCharms() {
    return Array.isArray(deps.charms) ? deps.charms : [];
  }

  function paletteSeeds(paletteId) {
    if (Array.isArray(deps.unlocks)) {
      const tier = deps.unlocks.find((u) => Array.isArray(u.palettes) && u.palettes.some((p) => canonPalette(p) === paletteId));
      if (tier) return tier.seeds;
    }
    return PALETTE_SEEDS_FALLBACK[paletteId] ?? 0;
  }

  function paletteName(id) {
    return T.palettes[id] || id;
  }

  // ----- shared pieces ----------------------------------------------------
  /** A button that also pings deps.onUiTap for the UI tick sound. */
  function btn(label, onClick, { cls = '', sub = null, attrs = {} } = {}) {
    const children = sub
      ? [h('span', { class: 'main' }, label), h('span', { class: 'sub' }, sub)]
      : [label];
    return h('button', {
      type: 'button',
      class: `btn ${cls}`.trim(),
      ...attrs,
      onClick: () => {
        call(deps.onUiTap);
        call(onClick);
      },
    }, ...children);
  }

  function backButton(onBack) {
    return h('button', {
      type: 'button',
      class: 'back-btn',
      'aria-label': T.buttons.back,
      onClick: () => { call(deps.onUiTap); call(onBack); },
    }, '‹');
  }

  function topbar(title, onBack) {
    return h('div', { class: 'topbar' }, backButton(onBack), h('h1', { text: title }));
  }

  function charmGlyphRow(ids) {
    const row = h('div', { class: 'glyph-row' });
    for (const id of ids || []) {
      const c = charmById(id);
      row.append(h('span', { class: 'glyph-chip', title: c.name },
        h('span', { 'aria-hidden': 'true' }, c.glyph),
        h('span', { class: 'name' }, c.name)));
    }
    return row;
  }

  function rarityTag(rarity) {
    const r = rarity || 'common';
    return h('span', { class: `rarity ${r}` }, T.draft.rarity[r] || r);
  }

  // ----- charm examples (computed from the hooks, formatted here) ---------
  /** A scoring context with nothing special going on: a group of 4 of `kind`. */
  const neutralCtx = (kind, extra = {}) => ({
    k: 4, kind, kindsInGroup: new Set([kind]), isFullColumn: false,
    boardMoveIndex: 1, lastK: 0, maxKThisBoard: 9, charmCount: 1, ...extra,
  });

  /** Score `ctx` with just this charm held; null when applyScore is unavailable. */
  function score(ctx, c) {
    if (typeof deps.applyScore !== 'function') return null;
    try {
      const r = deps.applyScore(ctx, [c]);
      return r && Array.isArray(r.breakdown) && r.breakdown.length ? r.points : null;
    } catch {
      return null;
    }
  }

  /** The one flower kind a colour charm boosts (0–4), or null. */
  function colourKindOf(c) {
    if (!c.hooks || typeof c.hooks.scoreMods !== 'function') return null;
    const hits = [0, 1, 2, 3, 4].filter((kind) => score(neutralCtx(kind), c) != null);
    return hits.length === 1 ? hits[0] : null;
  }

  /**
   * One truthful example line per charm, computed from its hooks on a
   * representative situation (docs/FIRST_RUN_UX.md §4). Null when nothing
   * fits (the blurb then stands alone).
   */
  function exampleFor(c) {
    const hooks = (c && c.hooks) || {};
    try {
      if (typeof hooks.scoreMods === 'function') {
        const base4 = 160;
        const kind = colourKindOf(c);
        if (kind != null) {
          return fmt(T.draft.exColour, { flowers: T.draft.flowersPlural[kind], before: base4, after: score(neutralCtx(kind), c) });
        }
        const any = score(neutralCtx(0), c);
        if (any != null) {
          const withThree = score(neutralCtx(0, { charmCount: 3 }), c);
          if (withThree != null && withThree !== any) return fmt(T.draft.exMoon, { before: base4, after: withThree });
          return fmt(T.draft.exAny, { before: base4, after: any });
        }
        const first = score(neutralCtx(0, { boardMoveIndex: 0 }), c);
        if (first != null) return fmt(T.draft.exFirstClear, { before: base4, after: first });
        const pair = score(neutralCtx(0, { k: 2 }), c);
        if (pair != null) return fmt(T.draft.exPair, { before: 40, after: pair });
        const column = score(neutralCtx(0, { k: 7, isFullColumn: true }), c);
        if (column != null) return fmt(T.draft.exColumn, { before: 490, after: column });
        const twin = score(neutralCtx(0, { lastK: 4 }), c);
        if (twin != null) return fmt(T.draft.exTwin, { before: base4, after: twin });
        const biggest = score(neutralCtx(0, { k: 6, maxKThisBoard: 3 }), c);
        if (biggest != null) return fmt(T.draft.exBiggest, { before: 360, after: biggest });
        const bloom = score(neutralCtx(0, { k: 6 }), c);
        if (bloom != null) return fmt(T.draft.exBloom, { before: 360, after: bloom });
      }
      if (typeof hooks.boardStart === 'function') {
        const p = hooks.boardStart({ charms: [c.id] }) || {};
        if (typeof p.movesDelta === 'number' && p.movesDelta) return fmt(T.draft.exMoves, { before: 10, after: 10 + p.movesDelta });
        if (typeof p.targetMult === 'number' && p.targetMult !== 1) return fmt(T.draft.exTarget, { before: 300, after: Math.round(300 * p.targetMult) });
      }
      if (typeof hooks.boardWin === 'function') {
        const p = hooks.boardWin({ score: 500, target: 300, moves: 3 }) || {};
        // Quote the same total the board-cleared card shows (flat bonus + per-move).
        if (typeof p.seedsPerMove === 'number') return fmt(T.draft.exSeedsPerMove, { before: boardClearSeeds(3), after: boardClearSeeds(3, p.seedsPerMove) });
        if (typeof p.carryScore === 'number' && p.carryScore) return fmt(T.draft.exCarry, { carry: p.carryScore });
      }
      if (typeof hooks.onClear === 'function') {
        const p = hooks.onClear({ k: 6, kind: 0, kindsInGroup: new Set([0]) }, { pollenCounter: 3 }) || {};
        if (typeof p.movesDelta === 'number' && p.movesDelta > 0) return T.draft.exRefund;
        if (p.spawnWildInCleared) return T.draft.exSpawnWild;
        if (p.plantWild) return T.draft.exPlantWild;
        if (p.shuffleOne) return T.draft.exShuffle;
      }
      if (hooks.allowSingleton === true) return T.draft.exCompost;
      if (hooks.hint === true) return T.draft.exHint;
      if (hooks.wildIsAllKinds === true) return T.draft.exRainbow;
      if (typeof hooks.seedsPer50 === 'number' && hooks.seedsPer50) return fmt(T.draft.exSeedBank, { seeds: Math.floor(400 / 50) * hooks.seedsPer50 });
    } catch {
      /* an example is a nicety; never let it break the draft */
    }
    return null;
  }

  /** Small flower tile in its palette colour (e.g. a red ● before "Poppies"). */
  function kindDot(kind) {
    return h('span', {
      class: 'kind-dot',
      'aria-hidden': 'true',
      style: { background: `var(--kind-${kind})` },
    }, GLYPHS[kind]);
  }

  /**
   * Charm card used by draft / replace / charm book.
   *   opts.onClick     makes it a <button>
   *   opts.locked      greyed glyph, shows unlock seeds
   *   opts.incoming    highlighted as the new charm
   *   opts.held        marked as currently in the player's pouch
   *   opts.example     add the computed example line
   *   opts.go          chevron in the last column (a tappable choice)
   */
  function charmCard(charm, opts = {}) {
    const c = charmById(charm);
    const tag = opts.onClick ? 'button' : 'div';
    const meta = opts.locked
      ? fmt(T.charmBook.locked, { seeds: c.unlockSeeds })
      : opts.held ? T.charmBook.held : null;
    const kind = colourKindOf(c);
    const example = opts.example ? exampleFor(c) : null;
    const last = meta ? h('span', { class: 'charm-meta' }, meta)
      : opts.go ? h('span', { class: 'charm-go', 'aria-hidden': 'true' }, '›') : null;
    return h(tag, {
      type: opts.onClick ? 'button' : null,
      class: `charm-card${opts.locked ? ' locked' : ''}${opts.incoming ? ' incoming' : ''}${opts.selected ? ' selected' : ''}${opts.held ? ' held' : ''}${last ? '' : ' no-meta'}`,
      dataset: { charm: c.id, testid: `charm-${c.id}` },
      'aria-label': opts.onClick ? `${c.name}. ${c.blurb}${example ? `. ${example}` : ''}` : null,
      onClick: opts.onClick ? () => { call(deps.onUiTap); opts.onClick(c); } : null,
    },
      h('span', { class: 'charm-glyph', 'aria-hidden': 'true' }, c.glyph),
      h('span', { class: 'charm-text' },
        h('span', { class: 'charm-name' }, c.name, opts.showRarity ? rarityTag(c.rarity) : null),
        h('span', { class: 'charm-blurb' }, kind != null ? kindDot(kind) : null, c.blurb || ''),
        example ? h('span', { class: 'charm-example', 'data-testid': 'charm-example' }, kind != null ? kindDot(kind) : null, example) : null),
      last
    );
  }

  function stat(label, value, accent = false) {
    return h('div', { class: 'stat' },
      h('span', { class: 'label' }, label),
      h('span', { class: `value${accent ? ' accent' : ''}` }, value));
  }

  // ----- screen builders --------------------------------------------------
  const builders = {
    // ---------------------------------------------------------------- home
    home(p = {}) {
      const seeds = p.lifetimeSeeds | 0;
      const seedsText = seeds === 0 ? T.home.lifetimeSeedsNone
        : seeds === 1 ? T.home.lifetimeSeedsOne
        : fmt(T.home.lifetimeSeeds, { seeds });

      const flowers = h('div', { class: 'flowers', 'aria-hidden': 'true' },
        ...[0, 1, 2, 3, 4].map((k) => h('span', { style: { background: `var(--kind-${k})` } }, GLYPHS[k])));

      let dailySub = T.home.dailyHint;
      if (p.dailyBest && p.today && p.dailyBest.date === p.today) {
        dailySub = fmt(T.home.dailyBest, { seeds: p.dailyBest.seeds });
      }

      // A live run: Continue is the primary action; the mode buttons start fresh.
      const r = p.resume;
      let continueBtn = null;
      if (r) {
        const n = (r.boardIndex | 0) + 1;
        const sub = r.mode === 'zen' ? T.home.continueHintZen
          : r.mode === 'daily' ? fmt(T.home.continueHintDaily, { n, total: BOARDS })
          : r.moves === 1 ? fmt(T.home.continueHintOneMove, { n, total: BOARDS })
          : fmt(T.home.continueHint, { n, total: BOARDS, moves: r.moves | 0 });
        continueBtn = btn(T.home.continue, p.onContinue, { cls: 'primary stacked', sub, attrs: { 'data-testid': 'btn-continue' } });
      }

      return h('section', { class: 'screen', 'data-screen': 'home' },
        h('div', { class: 'screen-body' },
          h('div', { class: 'home-hero' },
            flowers,
            h('h1', { text: T.home.title }),
            h('p', { class: 'lead', text: T.home.subtitle }),
            h('p', { class: 'seeds' }, h('strong', {}, seedsText))),
        ),
        h('div', { class: 'actions' },
          continueBtn,
          btn(T.home.season, p.onSeason, { cls: `${r ? '' : 'primary '}stacked`, sub: r && r.mode !== 'zen' ? T.home.seasonHintFresh : T.home.seasonHint, attrs: { 'data-testid': 'btn-season' } }),
          btn(T.home.daily, p.onDaily, { cls: 'stacked', sub: dailySub, attrs: { 'data-testid': 'btn-daily' } }),
          btn(T.home.zen, p.onZen, { cls: 'stacked', sub: T.home.zenHint, attrs: { 'data-testid': 'btn-zen' } }),
          h('div', { class: 'actions row', style: { paddingTop: '0' } },
            btn(T.home.charmBook, p.onCharmBook, { cls: 'quiet', attrs: { 'data-testid': 'btn-charm-book' } }),
            btn(T.home.settings, p.onSettings, { cls: 'quiet', attrs: { 'data-testid': 'btn-settings' } }))));
    },

    // --------------------------------------------------------------- recap
    recap(p = {}) {
      const charmsN = (p.charms || []).length;
      const charmsText = charmsN === 0 ? T.recap.charmsNone
        : charmsN === 1 ? T.recap.charmOne : fmt(T.recap.charms, { n: charmsN });
      const zen = p.mode === 'zen';
      const modeLine = p.mode === 'daily' ? T.recap.daily : zen ? T.recap.zen : null;

      // "Board 4 of 8 · 3 charms · 6 moves left · 410 / 915"
      const parts = zen
        ? [charmsText]
        : [
          fmt(T.recap.board, { n: (p.boardIndex | 0) + 1, total: BOARDS }),
          charmsText,
          plural(T.recap.moveOne, T.recap.moves, p.moves | 0),
          fmt(T.recap.score, { score: p.score | 0, target: p.target | 0 }),
        ];

      return h('section', { class: 'screen card-screen', 'data-screen': 'recap' },
        h('div', { class: 'card centered pop' },
          h('h2', { text: T.recap.title }),
          modeLine ? h('p', { class: 'muted', text: modeLine }) : null,
          h('p', { class: 'lead recap-line' }, ...parts.flatMap((t, i) => (i ? [h('span', { class: 'dot', 'aria-hidden': 'true' }, ' · '), t] : [t]))),
          charmGlyphRow(p.charms),
          h('div', { class: 'actions' },
            btn(T.recap.continue, p.onContinue, { cls: 'primary', attrs: { 'data-testid': 'btn-continue' } }),
            btn(T.recap.fresh, p.onFresh, { cls: 'quiet', attrs: { 'data-testid': 'btn-fresh' } }))));
    },

    // --------------------------------------------------------------- draft
    draft(p = {}) {
      const el = h('section', { class: 'screen card-screen', 'data-screen': 'draft' });
      const cards = h('div', { class: 'charm-cards' },
        ...(p.options || []).map((id) => charmCard(id, {
          showRarity: true,
          example: true,
          go: true,
          onClick: (c) => call(p.onPick, c.id),
        })));
      // "What are charms?" → a four-line sheet over the draft.
      function openExplainer() {
        const sheet = h('div', { class: 'confirm', role: 'dialog', 'aria-modal': 'true', 'data-testid': 'sheet-charms' },
          h('div', { class: 'card' },
            h('h2', { text: T.draft.explainerTitle }),
            h('ul', { class: 'explainer' }, ...T.draft.explainer.map((t) => h('li', { text: t }))),
            h('div', { class: 'actions' },
              btn(T.draft.explainerClose, () => sheet.remove(), { cls: 'primary', attrs: { 'data-testid': 'btn-explainer-close' } }))));
        el.append(sheet);
      }
      const link = h('button', {
        type: 'button',
        class: 'link-btn',
        'data-testid': 'btn-what-charms',
        onClick: () => { call(deps.onUiTap); openExplainer(); },
      }, T.draft.whatAreCharms);
      el.append(h('div', { class: 'card pop' },
        h('h2', { text: T.draft.title }),
        h('p', { class: 'lead', text: T.draft.subtitle }),
        link,
        cards,
        h('div', { class: 'actions' },
          btn(T.draft.skip, p.onSkip, { cls: 'quiet', attrs: { 'data-testid': 'btn-skip' } }))));
      return el;
    },

    // ------------------------------------------------------------- replace
    replace(p = {}) {
      const incoming = charmById(p.incoming);
      const held = h('div', { class: 'charm-cards' },
        ...(p.held || []).map((id) => charmCard(id, {
          onClick: (c) => call(p.onReplace, c.id, incoming.id),
        })));
      return h('section', { class: 'screen', 'data-screen': 'replace' },
        h('div', { class: 'screen-body' },
          h('h2', { text: T.replace.title }),
          h('p', { class: 'lead', text: fmt(T.replace.body, { name: incoming.name }) }),
          h('h3', { text: T.replace.incoming }),
          charmCard(incoming, { incoming: true, showRarity: true }),
          h('h3', { text: T.replace.held }),
          h('p', { class: 'muted', text: T.replace.pick }),
          held),
        h('div', { class: 'actions' },
          btn(T.replace.skip, p.onSkip, { cls: 'primary', attrs: { 'data-testid': 'btn-skip' } })));
    },

    // ------------------------------------------------------------ boardWon
    boardWon(p = {}) {
      const left = p.leftoverMoves | 0;
      const seeds = p.seedsEarned | 0;
      const line = left === 0 ? fmt(T.boardWon.lineNone, { seeds })
        : left === 1 ? fmt(T.boardWon.lineOne, { seeds }) : fmt(T.boardWon.line, { seeds, n: left });
      const next = p.onNext || p.onDismiss;
      const label = p.hasDraft === false ? T.boardWon.nextBoard : T.boardWon.pickCharm;
      return h('section', { class: 'screen card-screen', 'data-screen': 'boardWon' },
        h('div', { class: 'card centered pop' },
          h('h2', { text: p.fullBloom ? T.boardWon.fullBloom : fmt(T.boardWon.title, { n: (p.boardIndex | 0) + 1 }) }),
          h('p', { class: 'lead', text: T.boardWon.filled }),
          h('p', { class: 'lead board-won-line', 'data-testid': 'board-won-line', text: line }),
          p.firstTime ? h('p', { class: 'lead', 'data-testid': 'board-won-first', text: T.boardWon.firstTime }) : null,
          p.firstTime ? h('p', { class: 'muted', text: T.boardWon.seedsHint }) : null,
          h('div', { class: 'actions' },
            btn(label, next, { cls: 'primary', attrs: { 'data-testid': 'btn-board-next' } }))));
    },

    // -------------------------------------------------------------- runEnd
    runEnd(p = {}) {
      const won = !!p.won;
      const zen = p.mode === 'zen';
      const title = won ? T.runEnd.titleWon : T.runEnd.titleEnded;
      const subtitle = zen ? T.runEnd.subtitleZen : won ? T.runEnd.subtitleWon : T.runEnd.subtitleEnded;

      const mins = p.minutesToday;
      let played = null;
      if (mins != null) {
        const m = Math.round(mins);
        played = m < 1 ? T.runEnd.playedTodayShort : m === 1 ? T.runEnd.playedTodayOne : fmt(T.runEnd.playedToday, { n: m });
      }

      // Unlocks are announced one at a time: a banner + "Next" button steps
      // through them, then the final actions appear.
      const unlocks = Array.isArray(p.unlocks) ? p.unlocks.slice() : [];
      const unlockHost = h('div', { class: 'unlock-host' });
      const actions = h('div', { class: 'actions' });

      function renderActions() {
        actions.replaceChildren(
          btn(T.runEnd.replant, p.onReplant, {
            cls: 'primary stacked centered',
            sub: p.mode === 'daily' ? T.runEnd.replantHintDaily : T.runEnd.replantHint,
            attrs: { 'data-testid': 'btn-replant' },
          }),
          btn(T.runEnd.home, p.onHome, { cls: 'quiet', attrs: { 'data-testid': 'btn-home' } }));
      }

      function showUnlock(i) {
        const u = unlocks[i];
        if (!u) { unlockHost.replaceChildren(); renderActions(); return; }
        let glyph, label, name;
        if (u.type === 'palette') {
          glyph = '◐';
          label = fmt(T.runEnd.unlockPalette, { name: paletteName(canonPalette(u.id)) });
          name = paletteName(canonPalette(u.id));
        } else {
          const c = charmById(u.id);
          glyph = c.glyph;
          label = fmt(T.runEnd.unlockCharm, { name: c.name });
          name = c.blurb || c.name;
        }
        unlockHost.replaceChildren(
          h('div', { class: 'unlock-banner', role: 'status' },
            h('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph),
            h('span', { class: 'text' },
              h('span', { class: 'label' }, label),
              h('span', { class: 'name' }, name)),
            unlocks.length > 1 ? h('span', { class: 'count' }, `${i + 1}/${unlocks.length}`) : null));
        actions.replaceChildren(
          btn(T.runEnd.unlockNext, () => showUnlock(i + 1), { cls: 'primary', attrs: { 'data-testid': 'btn-next' } }));
      }

      // No unlock this run: show how close the next one is instead.
      const toNext = p.nextUnlockIn;
      const nextLine = unlocks.length === 0 && Number.isFinite(toNext) && toNext > 0 && !zen
        ? h('p', { class: 'muted', text: toNext === 1 ? T.runEnd.nextUnlockOne : fmt(T.runEnd.nextUnlock, { n: toNext }) })
        : null;

      const stats = h('div', { class: 'stats' },
        stat(T.runEnd.seeds, String(p.seeds | 0), true),
        p.bestGroup ? stat(T.runEnd.bestGroup, fmt(T.runEnd.bestGroupValue, { k: p.bestGroup | 0 })) : null,
        !zen && p.boardsCleared != null ? stat(T.runEnd.boardsCleared, `${p.boardsCleared | 0} / ${BOARDS}`) : null);

      // Why the season ended, in one factual line (docs/FIRST_RUN_UX.md §6).
      const why = !won && !zen && Number.isFinite(p.target)
        ? h('p', { class: 'lead', 'data-testid': 'run-end-why', text: fmt(T.runEnd.outOfMoves, { n: (p.boardIndex | 0) + 1, target: p.target | 0, score: p.score | 0 }) })
        : null;

      const el = h('section', { class: 'screen', 'data-screen': 'runEnd' },
        h('div', { class: 'screen-body' },
          h('div', { class: 'card centered pop' },
            h('h1', { text: title }),
            why,
            h('p', { class: won ? 'lead' : 'muted', text: subtitle }),
            zen ? null : stats,
            p.gentleNext ? h('p', { class: 'muted', text: T.runEnd.gentleNext }) : null,
            unlockHost,
            nextLine,
            played ? h('p', { class: 'muted', style: { marginTop: '14px' }, text: `${T.runEnd.goodStop} ${played}` }) : h('p', { class: 'muted', text: T.runEnd.goodStop }))),
        actions);

      showUnlock(0);
      return el;
    },

    // ------------------------------------------------------------ settings
    settings(p = {}) {
      const s = p.settings || deps.settings || {};
      const unlocked = new Set((p.unlockedPalettes || ['meadow']).map(canonPalette));
      const lifetime = p.lifetimeSeeds | 0;

      function toggleRow(key, label, hint, disabled = false) {
        const row = h('button', {
          type: 'button',
          class: 'setting-row',
          role: 'switch',
          'aria-checked': s[key] ? 'true' : 'false',
          'aria-disabled': disabled ? 'true' : null,
          dataset: { setting: key, testid: TOGGLE_TESTIDS[key] || `toggle-${key}` },
        },
          h('span', { class: 'setting-text' },
            h('span', { class: 'setting-label' }, label),
            hint ? h('span', { class: 'setting-hint' }, hint) : null),
          h('span', { class: 'switch', 'aria-hidden': 'true' }));
        row.addEventListener('click', () => {
          call(deps.onUiTap);
          if (disabled) return;
          const next = !s[key];
          s[key] = next; // optimistic; the controller is the source of truth via onSettings
          row.setAttribute('aria-checked', next ? 'true' : 'false');
          call(deps.onSettings, { [key]: next });
        });
        return row;
      }

      const paletteGrid = h('div', { class: 'palette-grid', role: 'radiogroup', 'aria-label': T.settings.palette });
      function paintPalettes() {
        paletteGrid.replaceChildren(...PALETTE_IDS.map((id) => {
          const isUnlocked = unlocked.has(id) || paletteSeeds(id) <= lifetime;
          const selected = canonPalette(s.palette || 'meadow') === id;
          const swatches = h('span', { class: 'swatches', 'aria-hidden': 'true' },
            ...[0, 1, 2, 3, 4].map((k) => h('span', { style: { background: swatchColor(id, k) } })));
          const opt = h('button', {
            type: 'button',
            class: `palette-option${selected ? ' selected' : ''}${isUnlocked ? '' : ' locked'}`,
            role: 'radio',
            'aria-checked': selected ? 'true' : 'false',
            'aria-disabled': isUnlocked ? null : 'true',
            'aria-label': isUnlocked ? paletteName(id) : `${paletteName(id)}. ${fmt(T.settings.paletteLockedLabel, { seeds: paletteSeeds(id) })}`,
            dataset: { palette: id, testid: `palette-${id}` },
          },
            swatches,
            h('span', { class: 'palette-name' }, paletteName(id)),
            isUnlocked ? null : h('span', { class: 'palette-lock' }, '🔒 ', fmt(T.settings.paletteLocked, { seeds: paletteSeeds(id) })));
          opt.addEventListener('click', () => {
            call(deps.onUiTap);
            if (!isUnlocked) return;
            s.palette = id;
            call(deps.onSettings, { palette: id });
            paintPalettes();
          });
          return opt;
        }));
      }
      paintPalettes();

      // Reset confirm sheet
      const el = h('section', { class: 'screen', 'data-screen': 'settings' });
      function openConfirm() {
        const sheet = h('div', { class: 'confirm', role: 'dialog', 'aria-modal': 'true' },
          h('div', { class: 'card' },
            h('h2', { text: T.settings.resetConfirmTitle }),
            h('p', { text: T.settings.resetConfirmBody }),
            h('div', { class: 'actions' },
              btn(T.settings.resetYes, () => { sheet.remove(); call(p.onReset); }, { cls: 'danger', attrs: { 'data-testid': 'btn-reset-confirm' } }),
              btn(T.settings.resetNo, () => sheet.remove(), { cls: 'primary' }))));
        el.append(sheet);
      }

      el.append(
        topbar(T.settings.title, p.onBack),
        h('div', { class: 'screen-body' },
          toggleRow('sound', T.settings.sound),
          // iOS has no Vibration API: say so instead of offering a dead switch.
          p.hapticsSupported === false
            ? toggleRow('haptics', T.settings.haptics, T.settings.hapticsUnavailable, true)
            : toggleRow('haptics', T.settings.haptics),
          toggleRow('reduceEffects', T.settings.reduceEffects, T.settings.reduceEffectsHint),
          toggleRow('largeText', T.settings.largeText),
          h('h3', { text: T.settings.palette }),
          paletteGrid,
          h('div', { style: { height: '20px' } }),
          btn(T.settings.reset, openConfirm, { cls: 'danger', attrs: { 'data-testid': 'btn-reset' } })),
        h('div', { class: 'actions' },
          btn(T.settings.back, p.onBack, { cls: 'primary', attrs: { 'data-testid': 'btn-close' } })));
      return el;
    },

    // ----------------------------------------------------------- charmBook
    charmBook(p = {}) {
      const unlocked = new Set(p.unlockedCharmIds || []);
      const held = new Set(p.heldCharmIds || []);
      const charms = allCharms();
      // Held charms first (their rules are what a mid-run visitor came for),
      // then unlocked, then locked by threshold.
      const rank = (c) => (held.has(c.id) ? 0 : unlocked.has(c.id) ? 1 : 2);
      const sorted = charms.slice().sort((a, b) => rank(a) - rank(b) || (a.unlockSeeds | 0) - (b.unlockSeeds | 0));
      const count = charms.filter((c) => unlocked.has(c.id)).length;

      const list = h('div', { class: 'charm-book-list' },
        ...sorted.map((c) => charmCard(c, {
          locked: !unlocked.has(c.id),
          held: held.has(c.id),
          showRarity: true,
          example: true,
          selected: !!p.scrollTo && c.id === p.scrollTo,
        })));
      // Opened from a charm slot: bring that charm into view once mounted.
      if (p.scrollTo) {
        requestAnimationFrame(() => {
          const card = list.querySelector(`[data-charm="${p.scrollTo}"]`);
          try { if (card) card.scrollIntoView({ block: 'center' }); } catch { /* ignore */ }
        });
      }

      const key = h('div', { class: 'flower-key' },
        ...T.charmBook.flowers.map((name, k) => h('span', { class: 'key-item' },
          h('span', {
            class: 'key-swatch',
            'aria-hidden': 'true',
            style: k === 5 ? { background: 'var(--kind-5)' } : { background: `var(--kind-${k})` },
          }, GLYPHS[k]),
          name)));

      return h('section', { class: 'screen', 'data-screen': 'charmBook' },
        topbar(T.charmBook.title, p.onBack),
        h('div', { class: 'screen-body' },
          h('h3', { text: T.charmBook.howToPlay }),
          h('ul', { class: 'rules' }, ...T.charmBook.rules.map((r) => h('li', { text: r }))),
          h('h3', { text: T.charmBook.glyphKey }),
          key,
          h('p', { class: 'muted', style: { marginTop: '8px' }, text: T.charmBook.wildNote }),
          h('h3', { text: fmt(T.charmBook.unlockedCount, { n: count, total: charms.length || TOTAL_CHARMS }) }),
          list),
        h('div', { class: 'actions' },
          btn(T.buttons.back, p.onBack, { cls: 'primary', attrs: { 'data-testid': 'btn-close' } })));
    },

    // ------------------------------------------------------------ zenPause
    zenPause(p = {}) {
      const zen = p.mode == null || p.mode === 'zen';
      const copy = zen ? T.zenPause : T.pause;
      // Time made visible: Zen has no run-end card, so the pause sheet says it.
      let played = null;
      if (p.minutesToday != null) {
        const m = Math.round(p.minutesToday);
        const z = T.zenPause;
        played = m < 1 ? z.playedTodayShort : m === 1 ? z.playedTodayOne : fmt(z.playedToday, { n: m });
      }
      return h('section', { class: 'screen card-screen', 'data-screen': 'zenPause' },
        h('div', { class: 'card centered pop' },
          h('h2', { text: copy.title }),
          h('p', { class: 'lead', text: copy.body }),
          played ? h('p', { class: 'muted', text: played }) : null,
          h('div', { class: 'actions' },
            btn(copy.resume, p.onResume, { cls: 'primary', attrs: { 'data-testid': 'btn-resume' } }),
            btn(copy.settings, p.onSettings, { attrs: { 'data-testid': 'btn-settings' } }),
            p.onCharmBook ? btn(copy.charmBook, p.onCharmBook, { attrs: { 'data-testid': 'btn-charm-book' } }) : null,
            btn(copy.home, p.onHome, { cls: 'quiet', attrs: { 'data-testid': 'btn-home' } }))));
    },
  };

  /** Approximate swatch colours per palette for the picker (CSS vars only reflect the active palette). */
  function swatchColor(paletteId, k) {
    const table = {
      meadow:   ['#ff6b6b', '#4f8dff', '#ffd54a', '#c77dff', '#3ddc97'],
      dusk:     ['#ff7f6e', '#6ea8ff', '#ffe08a', '#d49cff', '#5fe3b1'],
      tidepool: ['#ff7a90', '#4ea3ff', '#ffe36b', '#b48cff', '#45e0c0'],
      night:    ['#ff6f8e', '#6c8cff', '#f6e27a', '#cf8cff', '#4fe0a0'],
    };
    return (table[paletteId] || table.meadow)[k];
  }

  // ----- public API -------------------------------------------------------
  /**
   * The game shell behind the overlay: inert while a screen is open. Without
   * native `inert` (iOS < 15.5, Chrome < 102) the CSS rule on
   * #app[aria-hidden="true"] removes pointer input and the shell's buttons
   * get tabindex=-1 so a hardware keyboard cannot Tab onto the board.
   */
  const hasInert = typeof HTMLElement !== 'undefined' && 'inert' in HTMLElement.prototype;
  function setShellInert(on) {
    const app = document.getElementById('app');
    if (!app) return;
    if (hasInert) {
      try { app.inert = on; } catch { /* ignore */ }
    }
    if (on) app.setAttribute('aria-hidden', 'true');
    else app.removeAttribute('aria-hidden');
    if (hasInert) return;
    for (const el of app.querySelectorAll('button, [tabindex]')) {
      if (on) {
        if (el.dataset.prevTabindex == null) {
          el.dataset.prevTabindex = el.getAttribute('tabindex') ?? '';
          el.setAttribute('tabindex', '-1');
        }
      } else if (el.dataset.prevTabindex != null) {
        if (el.dataset.prevTabindex === '') el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', el.dataset.prevTabindex);
        delete el.dataset.prevTabindex;
      }
    }
  }

  let settleTimer = null;

  function show(name, props = {}) {
    const build = builders[name];
    if (!build) {
      console.warn(`screens.show: unknown screen "${name}"`);
      return;
    }
    const el = build(props);
    root.replaceChildren(el);
    root.classList.add('open');
    root.dataset.screen = name;
    setShellInert(true);
    // Hide the shell entirely under full screens (a class, so no :has() needed).
    document.body.classList.toggle('full-screen-open', !el.classList.contains('card-screen'));
    // Input grace: ignore pointer input until the player has had time to see it.
    el.classList.add('settling');
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => el.classList.remove('settling'), SETTLE_MS);
    // Every screen carries a stable hook for the e2e smoke test.
    if (!el.dataset.testid) el.dataset.testid = `screen-${name}`;
    current = { name, el };
    // Move focus to the screen container (not a button, so no stray focus
    // ring on load) so screen readers announce the new content.
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch { /* ignore */ }
    call(deps.onNavigate, name, props);
    return el;
  }

  function hide() {
    root.replaceChildren();
    root.classList.remove('open');
    delete root.dataset.screen;
    document.body.classList.remove('full-screen-open');
    clearTimeout(settleTimer);
    setShellInert(false);
    current = null;
    call(deps.onNavigate, null);
  }

  /** Name of the visible screen, or null. */
  function currentName() {
    return current ? current.name : null;
  }

  return { show, hide, currentName };
}
