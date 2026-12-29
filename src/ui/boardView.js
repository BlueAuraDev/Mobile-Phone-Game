/**
 * Canvas flower board. Flowers sway at rest, pop on a match, and settle
 * after a cascade. Theme colours come from the active art direction.
 */

import { COLS, ROWS } from '../engine/board.js';
import { FLOWER_GLYPHS } from '../engine/levels.js';
import { themeById } from './themes.js';

export function mountBoardView(canvas) {
  const ctx = canvas.getContext('2d');
  let board = null;
  let theme = themeById('midnight');
  let reduce = false;
  let cursor = null;
  let pulse = null;
  let shake = 0;
  let particles = [];
  let anim = [];
  let running = true;
  let cssW = 360;
  let cssH = 420;
  let clock = 0;
  let glows = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cssW = Math.max(240, rect.width || 360);
    cssH = cssW * (ROWS / COLS) * 1.02;
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function layout() {
    const pad = 10;
    const gap = 6;
    const tile = Math.min((cssW - pad * 2 - gap * (COLS - 1)) / COLS, (cssH - pad * 2 - gap * (ROWS - 1)) / ROWS);
    const gridW = tile * COLS + gap * (COLS - 1);
    const gridH = tile * ROWS + gap * (ROWS - 1);
    const ox = (cssW - gridW) / 2;
    const oy = (cssH - gridH) / 2;
    return { pad, gap, tile, ox, oy };
  }

  function cellCenter(i) {
    const { gap, tile, ox, oy } = layout();
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    return {
      x: ox + c * (tile + gap) + tile / 2,
      y: oy + r * (tile + gap) + tile / 2,
      tile,
    };
  }

  function hit(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { gap, tile, ox, oy } = layout();
    for (let i = 0; i < COLS * ROWS; i++) {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const left = ox + c * (tile + gap);
      const top = oy + r * (tile + gap);
      if (x >= left && x <= left + tile && y >= top && y <= top + tile) return i;
    }
    return -1;
  }

  function drawFlower(x, y, tile, kind, frost, scale, index) {
    const sway = reduce ? 0 : Math.sin(clock * 1.6 + index * 0.7) * 0.06;
    const bob = reduce ? 0 : Math.sin(clock * 1.3 + index) * tile * 0.015;
    const s = tile * 0.40 * scale;
    const color = theme.flowers[kind] || '#ccc';
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(sway);
    ctx.fillStyle = theme.gloss ? 'rgba(0, 0, 0, 0.35)' : 'rgba(40, 24, 16, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.78, s * 0.58, s * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    if (theme.gloss) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
    }
    for (let p = 0; p < 6; p++) {
      const a = (Math.PI * 2 * p) / 6 - Math.PI / 2;
      const px = Math.cos(a) * s * 0.52;
      const py = Math.sin(a) * s * 0.52;
      ctx.beginPath();
      if (theme.gloss) {
        const g = ctx.createRadialGradient(px - s * 0.08, py - s * 0.1, s * 0.04, px, py, s * 0.42);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.28, color);
        g.addColorStop(1, shade(color, -28));
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = color;
      }
      ctx.ellipse(px, py, s * 0.38, s * 0.26, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.fillStyle = theme.gloss ? '#f7fbff' : theme.glow;
    ctx.arc(0, 0, s * 0.30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.12, -s * 0.16, s * 0.14, s * 0.08, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.gloss ? '#102038' : theme.ink;
    ctx.font = `700 ${Math.round(tile * 0.26)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(FLOWER_GLYPHS[kind] || '', 0, 1);
    if (frost) {
      ctx.strokeStyle = 'rgba(220, 244, 255, 0.95)';
      ctx.lineWidth = 3;
      roundRect(ctx, -tile * 0.38, -tile * 0.38, tile * 0.76, tile * 0.76, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, cssW, cssH);
    const jx = shake ? (Math.random() - 0.5) * shake : 0;
    const jy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.save();
    ctx.translate(jx, jy);
    roundRect(ctx, 0, 0, cssW, cssH, 22);
    ctx.fillStyle = theme.board;
    ctx.fill();

    if (board) {
      const { gap, tile, ox, oy } = layout();
      for (let i = 0; i < board.cells.length; i++) {
        const r = Math.floor(i / COLS);
        const c = i % COLS;
        const x = ox + c * (tile + gap);
        const y = oy + r * (tile + gap);
        roundRect(ctx, x, y, tile, tile, 12);
        ctx.fillStyle = theme.tile;
        ctx.fill();
        ctx.strokeStyle = theme.tileEdge;
        ctx.lineWidth = 1;
        ctx.stroke();
        if (cursor === i || pulse === i) {
          ctx.strokeStyle = pulse === i ? theme.glow : theme.ink;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        const glow = glows.find((g) => g.i === i);
        if (glow) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - glow.t);
          ctx.strokeStyle = theme.glow;
          ctx.shadowColor = theme.glow;
          ctx.shadowBlur = 16;
          ctx.lineWidth = 3;
          roundRect(ctx, x - 2, y - 2, tile + 4, tile + 4, 14);
          ctx.stroke();
          ctx.restore();
        }
      }

      const hidden = new Set(anim.filter((a) => a.kind === 'hide').map((a) => a.i));
      for (let i = 0; i < board.cells.length; i++) {
        if (hidden.has(i)) continue;
        const cell = board.cells[i];
        const { x, y } = cellCenter(i);
        const falling = anim.find((a) => a.kind === 'fall' && a.to === i);
        const pop = anim.find((a) => a.kind === 'pop' && a.i === i);
        let dx = x;
        let dy = y;
        let scale = 1;
        if (falling) {
          const t = settle(falling.t);
          const from = cellCenter(falling.from);
          dx = from.x + (x - from.x) * t;
          dy = from.y + (y - from.y) * Math.min(1, t);
        }
        if (pop) scale = pop.t < 0.35 ? 1 + pop.t * 0.45 : Math.max(0, 1.15 - (pop.t - 0.35) * 1.8);
        if (cell.weed) drawWeed(dx, dy, tile);
        else if (cell.stone) drawStone(dx, dy, tile, cell.stone);
        else if (cell.f != null) drawFlower(dx, dy, tile, cell.f, cell.frost, scale, i);
      }
    }

    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWeed(x, y, tile) {
    const sway = reduce ? 0 : Math.sin(clock * 2) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.strokeStyle = theme.id === 'jewel' || theme.id === 'midnight' ? '#8fbf6a' : '#5f8f45';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, tile * 0.22);
      ctx.quadraticCurveTo(i * 10, 0, i * 4, -tile * 0.24);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStone(x, y, tile, hp) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = hp > 1 ? '#8d8680' : '#c4bdb4';
    roundRect(ctx, -tile * 0.32, -tile * 0.28, tile * 0.64, tile * 0.56, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-tile * 0.08, -tile * 0.1, tile * 0.1, tile * 0.05, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d3834';
    ctx.font = `700 ${Math.round(tile * 0.28)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(hp), 0, 1);
    ctx.restore();
  }

  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    for (const a of anim) a.t = Math.min(1, a.t + dt / a.dur);
    anim = anim.filter((a) => a.t < 1);
    for (const g of glows) g.t = Math.min(1, g.t + dt / 0.38);
    glows = glows.filter((g) => g.t < 1);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      p.rot += p.spin * dt;
      p.life -= dt * 1.6;
    }
    particles = particles.filter((p) => p.life > 0);
    draw();
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);

  return {
    resize,
    setBoard(next) { board = next; },
    setTheme(id) { theme = themeById(id); },
    setSkin() {},
    setReduce(v) { reduce = !!v; if (reduce) { particles = []; shake = 0; } },
    setCursor(i) { cursor = i; },
    setPulse(i) { pulse = i; },
    hit,
    cellCenter,
    glow(indices) {
      if (reduce) return;
      for (const i of indices) glows.push({ i, t: 0 });
    },
    pop(indices) {
      if (reduce) return;
      for (const i of indices) anim.push({ kind: 'pop', i, t: 0, dur: 0.22 });
      for (const i of indices) anim.push({ kind: 'hide', i, t: 0, dur: 0.22 });
    },
    fall(moves) {
      if (reduce) return;
      for (const m of moves) anim.push({ kind: 'fall', from: m.from, to: m.to, t: 0, dur: 0.28 });
    },
    burst(index, kind) {
      if (reduce) return;
      const { x, y } = cellCenter(index);
      const color = theme.flowers[kind] || '#fff';
      for (let n = 0; n < 12; n++) {
        const a = (Math.PI * 2 * n) / 12;
        particles.push({
          x, y,
          vx: Math.cos(a) * (50 + (n % 3) * 18),
          vy: Math.sin(a) * 50 - 30,
          r: 3.2,
          rot: a,
          spin: 4,
          life: 1,
          color: n % 2 ? color : theme.glow,
        });
      }
    },
    shake(amount = 5) {
      if (!reduce) shake = amount;
    },
    destroy() {
      running = false;
      window.removeEventListener('resize', resize);
    },
  };
}

function shade(hex, amt) {
  const n = hex.replace('#', '');
  const num = parseInt(n, 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function settle(t) {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
