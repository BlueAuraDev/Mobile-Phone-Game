/**
 * Bloom Run controller. Owns screens, saves, and the play loop.
 * Engine modules stay pure; this file talks to the DOM, audio, and storage.
 */

import { LEVELS, WORLDS, levelById, dailyLevel, endlessLevel, FLOWER_PLAIN, FLOWER_GLYPHS, goalSentence } from './engine/levels.js';
import { startLevel, step, hintIndex } from './engine/game.js';
import {
  defaultProgress,
  repairProgress,
  refillLives,
  spendLife,
  recordWin,
  totalStars,
  newlyUnlocked,
  msToNextLife,
  dailyUnlocked,
  endlessUnlocked,
  canPlayLevel,
  MAX_LIVES,
} from './engine/progress.js';
import { KEYS, load, save, remove } from './platform/storage.js';
import { makeAudio } from './platform/audio.js';
import { makeHaptics } from './platform/haptics.js';
import { mountBoardView } from './ui/boardView.js';
import { THEMES, themeById } from './ui/themes.js';
import { BUILD } from './version.js';

const TEST = location.search.includes('test');
const audio = makeAudio();
const haptics = makeHaptics();

const settings = Object.assign(
  { sound: true, vibration: true, reduceMotion: false, theme: 'midnight' },
  load(KEYS.settings, {}),
);
let progress = repairProgress(load(KEYS.profile, defaultProgress()));
let run = load(KEYS.run, null);

const views = {
  home: document.getElementById('view-home'),
  map: document.getElementById('view-map'),
  play: document.getElementById('view-play'),
};
const overlay = document.getElementById('overlay');
const canvas = document.getElementById('board');
const view = mountBoardView(canvas);

let screen = 'home';
let level = null;
let busy = false;
let cursor = 0;
let pendingWin = null;
let idleTimer = 0;
let tutorialStep = 0;

function today() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function persist() {
  save(KEYS.profile, progress);
  save(KEYS.settings, settings);
  if (run && run.phase === 'play') save(KEYS.run, { level, state: run });
  else remove(KEYS.run);
}

function applySettings() {
  audio.setEnabled(settings.sound);
  haptics.setEnabled(settings.vibration);
  view.setReduce(settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
  const theme = themeById(settings.theme).id;
  settings.theme = theme;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  const themeColor = { midnight: '#0b1228', jewel: '#1b1433', wash: '#f7f1ea', cottage: '#fff4dc' };
  if (meta) meta.setAttribute('content', themeColor[theme] || '#0b1228');
  view.setTheme(theme);
}

function show(name) {
  screen = name;
  for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
  if (name === 'play') requestAnimationFrame(() => view.resize());
}

function hideOverlay() {
  overlay.hidden = true;
  overlay.innerHTML = '';
}

function card(html) {
  overlay.hidden = false;
  overlay.innerHTML = `<div class="card" role="dialog">${html}</div>`;
}

function petalText() {
  progress = refillLives(progress, Date.now());
  return '♥'.repeat(progress.lives) + '♡'.repeat(MAX_LIVES - progress.lives);
}

function renderHome() {
  progress = refillLives(progress, Date.now());
  const stars = totalStars(progress);
  document.getElementById('home-progress').textContent =
    `${stars} stars · level ${Math.min(progress.unlockedLevel, 36)} · ${progress.lives} petals`;
  const dailyBtn = document.getElementById('btn-daily');
  const endlessBtn = document.getElementById('btn-endless');
  dailyBtn.disabled = !dailyUnlocked(progress);
  endlessBtn.disabled = !endlessUnlocked(progress);
  dailyBtn.textContent = dailyUnlocked(progress) ? 'Daily Garden' : 'Daily Garden · clear level 3';
  endlessBtn.textContent = endlessUnlocked(progress) ? 'Endless Beds' : 'Endless Beds · clear level 6';
  show('home');
}

function renderMap() {
  progress = refillLives(progress, Date.now());
  document.getElementById('map-stars').textContent = `${totalStars(progress)} stars`;
  document.getElementById('map-lives').textContent = petalText();
  const root = document.getElementById('map-scroll');
  root.innerHTML = `<div class="garden"><div class="garden-sky" aria-hidden="true">
      <span class="blob" style="width:120px;height:120px;left:-20px;top:40px;background:var(--accent)"></span>
      <span class="blob" style="width:90px;height:90px;right:-10px;top:180px;background:var(--accent-2)"></span>
    </div>${WORLDS.map((world) => {
    const levels = LEVELS.filter((l) => l.world === world.id);
    const pins = levels.map((lvl, i) => {
      const locked = !canPlayLevel(progress, lvl.id);
      const stars = progress.stars[lvl.id] || 0;
      const current = lvl.id === progress.unlockedLevel;
      const y = 24 + i * 92;
      const swing = Math.sin(i * 0.9);
      const x = 50 + swing * 26;
      const side = swing >= 0 ? 'label-left' : 'label-right';
      return `<button type="button" class="pin ${side} ${locked ? 'locked' : ''} ${current ? 'current' : ''}"
        style="left:${x}%;top:${y}px" data-testid="level-${lvl.id}" data-level="${lvl.id}" ${locked ? 'disabled' : ''}
        aria-label="${lvl.name}${locked ? ', locked' : ''}">
        <span class="disc">${lvl.id}</span>
        <span class="label">${current ? lvl.name : locked ? '' : starGlyph(stars)}</span>
      </button>`;
    }).join('');
    const d = levels.map((_, i) => {
      const y = 50 + i * 92;
      const x = 50 + Math.sin(i * 0.9) * 26;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    return `<section class="world-gate"><h2>${world.name}</h2><p>${world.blurb}</p></section>
      <div class="path-stage"><svg viewBox="0 0 100 880" preserveAspectRatio="none" aria-hidden="true">
        <path d="${d}" fill="none" stroke="var(--path-edge)" stroke-width="7" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="var(--path)" stroke-width="4.2" stroke-linecap="round"/>
      </svg>${pins}</div>`;
  }).join('')}</div>`;
  root.querySelectorAll('[data-level]').forEach((btn) => {
    btn.addEventListener('click', () => openLevel(Number(btn.dataset.level)));
  });
  show('map');
  const current = root.querySelector('.node.current');
  if (current) current.scrollIntoView({ block: 'center' });
}

function starGlyph(n) {
  return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
}

function goalSummary(lvl) {
  return goalSentence(lvl).replace(/^Goal: /, '').replace(/ in \d+ moves\.$/, '');
}

function armIdleHint() {
  clearTimeout(idleTimer);
  if (!run || run.phase !== 'play' || screen !== 'play') return;
  idleTimer = setTimeout(() => {
    if (!run || run.phase !== 'play' || busy) return;
    const i = hintIndex(run);
    if (i != null) view.setPulse(i);
  }, 4000);
}

function openLevel(id) {
  const lvl = levelById(id);
  if (!lvl || !canPlayLevel(progress, id)) return;
  progress = refillLives(progress, Date.now());
  if (progress.lives <= 0) {
    const wait = Math.ceil(msToNextLife(progress, Date.now()) / 60000);
    card(`<h2>The petals are resting</h2>
      <p>A petal returns in about ${Math.max(1, wait)} min. Daily Garden and Endless Beds stay open.</p>
      <div class="row"><button class="btn primary" id="ov-ok">Back to the path</button></div>`);
    document.getElementById('ov-ok').onclick = () => { hideOverlay(); renderMap(); };
    return;
  }
  card(`<h2 data-testid="level-intro">${lvl.name}</h2>
    <p class="goal-line" data-testid="goal-sentence">${goalSentence(lvl)}</p>
    <p>Stars: finish the goal. Leave ${lvl.star2} moves for 2 stars, or ${lvl.star3} for 3.</p>
    ${lvl.intro ? `<p>${lvl.intro}</p>` : ''}
    <div class="row">
      <button class="btn" id="ov-back">Path</button>
      <button class="btn primary" data-testid="btn-start-level" id="ov-start">Start</button>
    </div>`);
  document.getElementById('ov-back').onclick = () => { hideOverlay(); renderMap(); };
  document.getElementById('ov-start').onclick = () => begin(lvl);
}

function begin(lvl) {
  hideOverlay();
  level = lvl;
  run = startLevel(lvl);
  cursor = 0;
  pendingWin = null;
  persist();
  show('play');
  paintPlay();
  audio.whoosh();
  tutorialStep = 0;
  if (lvl.id === 1 && !progress.tutorialDone) {
    tutorialStep = 1;
    setCoach('Tap the glowing group of matching flowers.');
    view.setPulse(hintIndex(run));
  } else if (lvl.intro && !progress.seenIntro[lvl.id]) {
    setCoach(lvl.intro);
  } else {
    setCoach('');
  }
  armIdleHint();
}

function setCoach(text) {
  const el = document.getElementById('coach');
  el.hidden = !text;
  el.textContent = text || '';
  if (text) el.setAttribute('data-testid', 'tutorial');
  else el.removeAttribute('data-testid');
}

function paintPlay() {
  if (!run || !level) return;
  document.getElementById('play-name').textContent =
    level.id === 'daily' ? 'Daily Garden' : level.id === 'endless' ? `Endless · wave ${run.wave}` : `${level.id} · ${level.name}`;
  document.getElementById('play-moves').textContent = `${run.moves} moves`;
  document.getElementById('play-score').textContent = String(run.score);
  document.getElementById('play-goals').innerHTML = run.goals.map((g) => {
    const have = g.type === 'score' ? run.score : g.type === 'endless' ? run.score : (g.have || 0);
    const need = g.type === 'score' ? g.target : g.type === 'endless' ? '∞' : g.count;
    const done = g.type !== 'endless' && have >= need;
    const label = g.type === 'collect' ? `${FLOWER_GLYPHS[g.kind]} ${FLOWER_PLAIN[g.kind]} ${have}/${need}`
      : g.type === 'score' ? `Score ${have}/${need}`
      : g.type === 'endless' ? `Score ${have}`
      : g.type === 'weed' ? `Weeds ${have}/${need}`
      : g.type === 'stone' ? `Stones ${have}/${need}`
      : g.type === 'frost' ? `Frost ${have}/${need}`
      : `${g.type} ${have}/${need}`;
    return `<span class="goal ${done ? 'done' : ''}">${label}</span>`;
  }).join('');
  view.setBoard(run.board);
  view.setCursor(cursor);
  document.getElementById('tool-can').querySelector('span').textContent = progress.tools.can || 0;
  document.getElementById('tool-shears').querySelector('span').textContent = progress.tools.shears || 0;
  document.getElementById('tool-shuffle').querySelector('span').textContent = progress.tools.shuffle || 0;
  document.getElementById('tool-can').disabled = !(progress.tools.can > 0) || run.phase !== 'play';
  document.getElementById('tool-shears').disabled = !(progress.tools.shears > 0) || run.phase !== 'play';
  document.getElementById('tool-shuffle').disabled = !(progress.tools.shuffle > 0) || run.phase !== 'play';
  document.getElementById('tool-shears').classList.toggle('armed', !!run.shearsArmed);
}

function scorePop(index, text) {
  const rect = canvas.getBoundingClientRect();
  const c = view.cellCenter(index);
  const el = document.createElement('div');
  el.className = 'pop';
  el.textContent = text;
  el.style.left = rect.left + c.x + 'px';
  el.style.top = rect.top + c.y + 'px';
  document.getElementById('fx').appendChild(el);
  setTimeout(() => el.remove(), 700);
}

async function onTap(index) {
  if (!run || run.phase !== 'play' || busy || index < 0) return;
  busy = true;
  const before = run;
  const result = step(run, { type: 'tap', index });
  run = result.state;
  const clear = result.events.find((e) => e.type === 'clear' || e.type === 'shear');
  const invalid = result.events.find((e) => e.type === 'invalid');
  if (invalid) {
    audio.invalid();
    view.shake(3);
    busy = false;
    paintPlay();
    return;
  }
  if (clear) {
    if (clear.group) {
      view.glow(clear.group);
      view.pop(clear.group);
    } else view.pop([index]);
    view.burst(index, clear.kind || 0);
    if (clear.bloom) {
      audio.bloom();
      haptics.bloom();
      view.shake(6);
    } else {
      audio.clear(clear.k || 2);
      haptics.tap();
    }
    if (clear.weeds || clear.stones || clear.frost) audio.chip();
    scorePop(index, '+' + (clear.points || 0));
    view.setPulse(null);
    if (level.id === 1 && !progress.tutorialDone) advanceTutorial();
    else {
      setCoach('');
      progress.seenIntro[level.id] = true;
    }
    armIdleHint();
  }
  paintPlay();
  persist();
  await wait(settings.reduceMotion ? 40 : 240);
  const fall = result.events.find((e) => e.type === 'fall');
  if (fall) view.fall(fall.moves);
  view.setBoard(run.board);
  await wait(settings.reduceMotion ? 20 : 180);
  busy = false;
  paintPlay();
  handleEnd(result.events);
  void before;
}

function advanceTutorial() {
  tutorialStep += 1;
  const lines = {
    2: 'Good. The goal at the top counts the flowers you collect.',
    3: 'Moves left are beside the level name. The bed ends if they run out.',
    4: 'Stars: finish the goal. Spare moves earn 2 or 3 stars.',
    5: 'Boosters: Can adds 3 moves. Shears clears one tile. Breeze reshuffles.',
  };
  if (lines[tutorialStep]) setCoach(lines[tutorialStep]);
  else {
    setCoach('');
    progress.tutorialDone = true;
  }
}

function handleEnd(events) {
  const won = events.find((e) => e.type === 'won');
  const lost = events.find((e) => e.type === 'lost');
  const endless = events.find((e) => e.type === 'endlessOver');
  if (won) finishWin(won.stars);
  else if (lost) finishLoss();
  else if (endless) finishEndless(endless.score);
}

function finishWin(stars) {
  audio.boardWon();
  haptics.win();
  const before = totalStars(progress);
  if (level.mode !== 'daily' && level.id !== 'daily' && level.id !== 'endless') {
    progress = recordWin(progress, level.id, stars);
  } else if (level.id === 'daily') {
    const prev = progress.daily && progress.daily.date === level.date ? progress.daily.stars : 0;
    progress.daily = { date: level.date, stars: Math.max(prev, stars) };
  }
  const gained = newlyUnlocked(before, totalStars(progress));
  if (gained.some((u) => u.id === 'tool-shears')) progress.tools.shears = Math.max(progress.tools.shears, 1);
  if (gained.some((u) => u.id === 'tool-shuffle')) progress.tools.shuffle = Math.max(progress.tools.shuffle, 1);
  run = null;
  persist();
  const unlockLine = gained.length ? `<p>Unlocked: ${gained.map((u) => u.name).join(', ')}</p>` : '';
  card(`<h2 data-testid="screen-win">Level clear</h2>
    <div class="stars" data-testid="star-row">${starGlyph(stars)}</div>
    <p>${stars} star${stars === 1 ? '' : 's'}. ${goalSentence(level)}</p>
    ${unlockLine}
    <div class="row">
      <button class="btn" id="ov-map">Path</button>
      <button class="btn primary" data-testid="btn-next" id="ov-next">${typeof level.id === 'number' && level.id < 36 ? 'Next level' : 'Done'}</button>
    </div>`);
  stars && setTimeout(() => audio.star(stars), 180);
  document.getElementById('ov-map').onclick = () => { hideOverlay(); renderMap(); };
  document.getElementById('ov-next').onclick = () => {
    hideOverlay();
    if (typeof level.id === 'number' && level.id < 36 && canPlayLevel(progress, level.id + 1)) begin(levelById(level.id + 1));
    else renderMap();
  };
}

function finishLoss() {
  audio.runEnded();
  if (level.id !== 'daily' && level.id !== 'endless') progress = spendLife(progress, Date.now());
  run = null;
  persist();
  card(`<h2>Out of moves</h2>
    <p>${goalSentence(level)} Your stars stay. ${level.id === 'daily' || level.id === 'endless' ? '' : petalText()}</p>
    <div class="row">
      <button class="btn" id="ov-map">Path</button>
      <button class="btn primary" id="ov-retry">Try again</button>
    </div>`);
  document.getElementById('ov-map').onclick = () => { hideOverlay(); level.id === 'daily' || level.id === 'endless' ? renderHome() : renderMap(); };
  document.getElementById('ov-retry').onclick = () => {
    hideOverlay();
    if (level.id === 'daily') begin(dailyLevel(today()));
    else if (level.id === 'endless') begin(endlessLevel(Date.now()));
    else if (progress.lives > 0) begin(level);
    else openLevel(level.id);
  };
}

function finishEndless(score) {
  progress.endlessBest = Math.max(progress.endlessBest || 0, score);
  run = null;
  persist();
  audio.runWon();
  card(`<h2>Beds at rest</h2>
    <p>Score ${score}. Best ${progress.endlessBest}.</p>
    <div class="row"><button class="btn primary" id="ov-ok">Home</button></div>`);
  document.getElementById('ov-ok').onclick = () => { hideOverlay(); renderHome(); };
}

function useTool(kind) {
  if (!run || run.phase !== 'play' || busy) return;
  if (kind === 'shears') {
    run = step(run, { type: 'armShears' }).state;
    paintPlay();
    return;
  }
  if ((progress.tools[kind] || 0) <= 0) return;
  progress.tools[kind] -= 1;
  run = step(run, { type: kind === 'can' ? 'can' : 'shuffle' }).state;
  audio.tapUi();
  persist();
  paintPlay();
}

function openSettings() {
  card(`<h2>Settings</h2>
    <div class="setting"><span>Sound</span><button data-testid="toggle-sound" id="set-sound">${settings.sound ? 'On' : 'Off'}</button></div>
    <div class="setting"><span>Vibration</span><button data-testid="toggle-vibration" id="set-vib">${settings.vibration ? 'On' : 'Off'}</button></div>
    <div class="setting"><span>Reduce motion</span><button id="set-reduce">${settings.reduceMotion ? 'On' : 'Off'}</button></div>
    <p>Art direction</p>
    <div class="theme-pick">
      ${Object.values(THEMES).map((t) => `<button type="button" data-theme-pick="${t.id}" class="${settings.theme === t.id ? 'on' : ''}">${t.name}</button>`).join('')}
    </div>
    <p class="fine" data-testid="build-version">Version ${BUILD}</p>
    <div class="row" style="margin-top:12px"><button class="btn primary" data-testid="btn-close" id="ov-ok">Close</button></div>`);
  const bind = (id, key) => {
    document.getElementById(id).onclick = () => {
      settings[key] = !settings[key];
      applySettings();
      persist();
      openSettings();
    };
  };
  bind('set-sound', 'sound');
  bind('set-vib', 'vibration');
  bind('set-reduce', 'reduceMotion');
  overlay.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.onclick = () => {
      settings.theme = btn.dataset.themePick;
      applySettings();
      persist();
      openSettings();
      if (screen === 'map') renderMap();
    };
  });
  document.getElementById('ov-ok').onclick = hideOverlay;
}

function openPause() {
  card(`<h2>Paused</h2>
    <p>${level ? goalSummary(level) : ''}</p>
    <div class="row">
      <button class="btn" id="ov-quit">Leave</button>
      <button class="btn" id="ov-settings">Settings</button>
      <button class="btn primary" id="ov-resume">Resume</button>
    </div>
    <p class="fine" style="color:#5c6b62;margin-top:10px">Tap groups of matching flowers. Clear beside weeds and stones. Frost thaws from a clear on or beside the flower.</p>`);
  document.getElementById('ov-resume').onclick = hideOverlay;
  document.getElementById('ov-settings').onclick = openSettings;
  document.getElementById('ov-quit').onclick = () => {
    hideOverlay();
    persist();
    if (level && (level.id === 'daily' || level.id === 'endless')) renderHome();
    else renderMap();
  };
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function bind() {
  document.getElementById('btn-play').onclick = () => { audio.tapUi(); renderMap(); };
  document.getElementById('btn-daily').onclick = () => {
    if (!dailyUnlocked(progress)) return;
    begin(dailyLevel(today()));
  };
  document.getElementById('btn-endless').onclick = () => {
    if (!endlessUnlocked(progress)) return;
    begin(endlessLevel('endless-' + today()));
  };
  document.getElementById('btn-home-settings').onclick = openSettings;
  document.getElementById('btn-map-settings').onclick = openSettings;
  document.getElementById('btn-map-home').onclick = renderHome;
  document.getElementById('btn-pause').onclick = openPause;
  document.getElementById('tool-can').onclick = () => useTool('can');
  document.getElementById('tool-shears').onclick = () => useTool('shears');
  document.getElementById('tool-shuffle').onclick = () => useTool('shuffle');

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    const i = view.hit(ev.clientX, ev.clientY);
    cursor = i < 0 ? cursor : i;
    onTap(i);
  });

  window.addEventListener('keydown', (ev) => {
    if (screen !== 'play' || !overlay.hidden) {
      if (ev.key === 'Escape') hideOverlay();
      return;
    }
    const col = cursor % 6;
    const row = Math.floor(cursor / 6);
    if (ev.key === 'ArrowLeft') cursor = row * 6 + Math.max(0, col - 1);
    else if (ev.key === 'ArrowRight') cursor = row * 6 + Math.min(5, col + 1);
    else if (ev.key === 'ArrowUp') cursor = Math.max(0, row - 1) * 6 + col;
    else if (ev.key === 'ArrowDown') cursor = Math.min(6, row + 1) * 6 + col;
    else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onTap(cursor); return; }
    else if (ev.key === 'Escape' || ev.key === 'p') { openPause(); return; }
    else return;
    ev.preventDefault();
    view.setCursor(cursor);
  });
}

async function healStaleBuild() {
  try {
    const res = await fetch('version.json', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data || !data.version || data.version === BUILD) return false;
    if (sessionStorage.getItem('bloom-healed') === data.version) return false;
    sessionStorage.setItem('bloom-healed', data.version);
    if (navigator.serviceWorker) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister()));
    }
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    location.reload();
    return true;
  } catch {
    return false;
  }
}

async function boot() {
  if (await healStaleBuild()) return;
  applySettings();
  bind();
  progress = refillLives(progress, Date.now());
  if (run && run.state && run.state.phase === 'play' && run.level) {
    level = run.level;
    run = run.state;
    show('play');
    paintPlay();
  } else {
    run = null;
    renderHome();
  }
  if ('serviceWorker' in navigator) {
    let refreshing = false;
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
    const watch = (reg) => {
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) worker.postMessage({ type: 'SKIP_WAITING' });
        });
      });
      reg.update().catch(() => {});
    };
    navigator.serviceWorker.register('sw.js').then(watch).catch(() => {
      navigator.serviceWorker.register('public/sw.js').then(watch).catch(() => {});
    });
  }
  if (TEST) {
    window.__bloom = {
      get state() { return run; },
      get progress() { return progress; },
      get screen() { return screen; },
      startLevel1() { begin(levelById(1)); },
      tap(i) { return onTap(i); },
      hint() { return run ? hintIndex(run) : null; },
    };
  }
}

boot();
