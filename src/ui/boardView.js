/**
 * Canvas flower board. Draws at device pixel ratio and animates falls,
 * pops, and a short shake. Hit testing stays in CSS pixels.
 */

import { COLS, ROWS } from '../engine/board.js';
import { FLOWER_GLYPHS } from '../engine/levels.js';

const COLORS = ['#e15b64', '#4f8fe8', '#e2b33a', '#9b74d6', '#5aaa62'];
const SKINS = {
  classic: { ring: 'rgba(255,255,255,0.35)', petal: 1 },
  dew: { ring: 'rgba(190,230,255,0.8)', petal: 1.05 },
  moon: { ring: 'rgba(220,210,255,0.85)', petal: 1 },
  gold: { ring: 'rgba(242, 196, 90, 0.95)', petal: 1.08 },
};

export function mountBoardView(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  let board = null;
  let skin = 'classic';
  let reduce = false;
  let cursor = null;
  let pulse = null;
  let shake = 0;
  let particles = [];
  let anim = [];
  let running = true;
  let cssW = 360;
  let cssH = 420;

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

  function drawFlower(x, y, tile, kind, frost, scale = 1) {
    const s = tile * 0.42 * scale * (SKINS[skin]?.petal || 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = COLORS[kind] || '#ccc';
    for (let p = 0; p < 5; p++) {
      const a = (Math.PI * 2 * p) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.42, s * 0.28, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.fillStyle = '#fff4cc';
    ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2116';
    ctx.font = `700 ${Math.round(tile * 0.28)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(FLOWER_GLYPHS[kind] || '', 0, 1);
    if (frost) {
      ctx.strokeStyle = 'rgba(210, 240, 255, 0.95)';
      ctx.lineWidth = 3;
      ctx.strokeRect(-tile * 0.38, -tile * 0.38, tile * 0.76, tile * 0.76);
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, cssW, cssH);
    const jx = shake ? (Math.random() - 0.5) * shake : 0;
    const jy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.save();
    ctx.translate(jx, jy);
    roundRect(ctx, 0, 0, cssW, cssH, 18);
    ctx.fillStyle = 'rgba(8, 22, 16, 0.28)';
    ctx.fill();

    if (board) {
      const { gap, tile, ox, oy } = layout();
      for (let i = 0; i < board.cells.length; i++) {
        const r = Math.floor(i / COLS);
        const c = i % COLS;
        const x = ox + c * (tile + gap);
        const y = oy + r * (tile + gap);
        roundRect(ctx, x, y, tile, tile, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        if (cursor === i || pulse === i) {
          ctx.strokeStyle = pulse === i ? '#ffe7a3' : 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 2;
          ctx.stroke();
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
          const t = ease(falling.t);
          const from = cellCenter(falling.from);
          dx = from.x + (x - from.x) * t;
          dy = from.y + (y - from.y) * t;
        }
        if (pop) scale = 1 - pop.t;
        if (cell.weed) drawWeed(dx, dy, tile);
        else if (cell.stone) drawStone(dx, dy, tile, cell.stone);
        else if (cell.f != null) drawFlower(dx, dy, tile, cell.f, cell.frost, scale);
      }
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawWeed(x, y, tile) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#8fbf6a';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, tile * 0.22);
      ctx.quadraticCurveTo(i * 10, 0, i * 4, -tile * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStone(x, y, tile, hp) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = hp > 1 ? '#8d8680' : '#b7b1aa';
    roundRect(ctx, -tile * 0.32, -tile * 0.28, tile * 0.64, tile * 0.56, 10);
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
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    for (const a of anim) a.t = Math.min(1, a.t + dt / a.dur);
    anim = anim.filter((a) => a.t < 1);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
      p.life -= dt * 1.8;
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
    setSkin(next) { skin = next || 'classic'; },
    setReduce(v) { reduce = !!v; if (reduce) { particles = []; shake = 0; } },
    setCursor(i) { cursor = i; },
    setPulse(i) { pulse = i; },
    hit,
    cellCenter,
    pop(indices) {
      if (reduce) return;
      for (const i of indices) anim.push({ kind: 'pop', i, t: 0, dur: 0.16 });
      for (const i of indices) anim.push({ kind: 'hide', i, t: 0, dur: 0.16 });
    },
    fall(moves) {
      if (reduce) return;
      for (const m of moves) anim.push({ kind: 'fall', from: m.from, to: m.to, t: 0, dur: 0.22 });
    },
    burst(index, kind) {
      if (reduce) return;
      const { x, y } = cellCenter(index);
      for (let n = 0; n < 8; n++) {
        const a = (Math.PI * 2 * n) / 8;
        particles.push({
          x, y,
          vx: Math.cos(a) * 70,
          vy: Math.sin(a) * 70 - 20,
          r: 3,
          life: 1,
          color: COLORS[kind] || '#fff',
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

function ease(t) {
  return 1 - Math.pow(1 - t, 3);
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
