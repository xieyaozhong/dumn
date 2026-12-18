/* 金色通道 · 像素演出與操作引擎
   192×80 的像素舞台：佈景、精靈、粒子特效、時間軸演出，以及可操作的像素人物。 */
(function () {
  'use strict';
  const W = 192, H = 80, STEP_DT = 1 / 24;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (BAY[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const EASE = {
    lin: t => t, in: t => t * t, out: t => 1 - (1 - t) * (1 - t),
    inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
  };
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- 繪圖基本功 ---------- */
  let g = null; // 目前繪製的 2D context
  function R(x, y, w, h, c) { if (!c || w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  const PAT = new Map();
  function pat(c, lv) {
    const k = c + '|' + lv; let p = PAT.get(k); if (p) return p;
    const cv = mk(4, 4), x = cv.getContext('2d'); x.fillStyle = c;
    for (let i = 0; i < 16; i++) if (BAY[i] < lv) x.fillRect(i & 3, i >> 2, 1, 1);
    p = g.createPattern(cv, 'repeat'); PAT.set(k, p); return p;
  }
  function DD(x, y, w, h, c, a) { // 抖動半透明（轉場用）
    const lv = Math.round(clamp(a, 0, 1) * 16); if (lv <= 0 || w <= 0 || h <= 0) return;
    if (lv >= 16) return R(x, y, w, h, c);
    g.fillStyle = pat(c, lv); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function D(x, y, w, h, c, a) { // 分階透明
    a = clamp(a, 0, 1); if (a <= 0.01 || w <= 0 || h <= 0) return;
    if (a >= 0.99) return R(x, y, w, h, c);
    g.globalAlpha = Math.ceil(a * 10) / 10; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.globalAlpha = 1;
  }
  function disc(cx, cy, r, c, a) {
    cx = Math.round(cx); cy = Math.round(cy); const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); if (r * r - dy * dy < 0) continue;
      if (a == null || a >= 1) R(cx - w, cy + dy, 2 * w + 1, 1, c); else D(cx - w, cy + dy, 2 * w + 1, 1, c, a);
    }
  }
  function ringD(cx, cy, r, c, a, sy) {
    if (r < 0.5) return; const n = Math.max(8, Math.round(r * 6.4)); g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const an = i / n * 6.2832, x = Math.round(cx + Math.cos(an) * r), y = Math.round(cy + Math.sin(an) * r * (sy || 1));
      if (a == null || a >= 1 || bay(x & 3, y & 3) < a) g.fillRect(x, y, 1, 1);
    }
  }
  function line(x0, y0, x1, y1, c, a) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    g.fillStyle = c;
    for (let i = 0; i < 600; i++) {
      if (a == null || bay(x0 & 3, y0 & 3) < a) g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break; const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  function glowD(x, y, r, c, a) { if (a <= 0) return; disc(x, y, r, c, a * 0.3); disc(x, y, r * 0.62, c, a * 0.55); disc(x, y, r * 0.3, c, Math.min(1, a * 1.1)); }
  function skyGrad(stops, y0, y1) {
    const img = g.createImageData(W, H), d = img.data, cs = stops.map(hexRGB), n = cs.length - 1;
    for (let y = 0; y < H; y++) {
      const t = clamp((y - y0) / Math.max(1, y1 - y0), 0, 1) * n;
      for (let x = 0; x < W; x++) {
        const i = clamp(Math.floor(t + bay(x, y) - 0.5), 0, n), c = cs[i], o = (y * W + x) * 4;
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }
  function fillBelow(fn, c, x0, x1, yMax) {
    x0 = x0 || 0; x1 = x1 == null ? W : x1; yMax = yMax || H;
    for (let x = x0; x < x1; x++) { const y = Math.round(fn(x)); if (y < yMax) R(x, y, 1, yMax - y, c); }
  }
  function crest(fn, c, dens, r) {
    for (let x = 0; x < W; x++) { if (fn(x + 1) - fn(x - 1) < 0 && r() < dens) P(x, Math.round(fn(x)), c); }
  }
  function starsAt(r, n, yMax, list, x0, x1) {
    x0 = x0 || 0; x1 = x1 || W;
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.floor(r() * (x1 - x0)), y = Math.floor(r() * yMax), b = r();
      const c = b > 0.88 ? '#ffffff' : b > 0.55 ? '#b4b4cc' : '#5e5e7e'; P(x, y, c);
      if (list && b > 0.6) list.push({ x, y, ph: r() * 6.28, sp: 1 + r() * 2 });
    }
  }
  function moon(x, y, rad, c1, c2) { disc(x, y, rad + 5, c1, 0.12); disc(x, y, rad + 2, c1, 0.18); disc(x, y, rad, c2); disc(x - 1, y - 1, rad - 1, c1); P(x + 1, y + 1, c2); P(x - 2, y + 2, c2); P(x + 2, y - 2, c2); }

  // 3×5 像素數字
  const DIG = {
    1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#']
  };
  function digit(n, x, y, c) { const d = DIG[n]; if (!d) return; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (d[j][i] === '#') P(x + i, y + j, c); }

  /* ---------- 調色盤 ---------- */
  const SKY = {
    night: ['#05050d', '#0a0a19', '#121127', '#1c162d', '#281d31'],
    day: ['#5a7ea2', '#83a1b4', '#b7baa8', '#e2ce9c'],
    dusk: ['#150b20', '#311432', '#632436', '#ad4638', '#ea8f4e'],
    dawn: ['#12142e', '#35284a', '#843f55', '#d2744c', '#f4be78'],
    storm: ['#2e1c10', '#4e321c', '#6e4a2c', '#8c6238'],
    machine: ['#02060a', '#041217', '#071f27', '#0b2d36'],
    space: ['#020207', '#04040d', '#070716'],
    red: ['#0c0406', '#1f080b', '#451311', '#722815'],
    sea: ['#1c3450', '#3a6282', '#78a0b4', '#b8cdca'],
    green: ['#3a6386', '#76a0b4', '#b6d0bf'],
    void: ['#010105', '#030714', '#070e22'],
    purple: ['#0a0412', '#170a26', '#26113b', '#341848'],
    gold: ['#2e1c0e', '#6e421c', '#b88236', '#eec474'],
    cave: ['#0a0604', '#140c08', '#1e140c', '#24180e']
  };
  const DPAL = { // far, mid, near, front, crest
    night: ['#251b2c', '#33232f', '#4a3331', '#3a2829', '#7d6f86'],
    day: ['#c08f58', '#d4a368', '#e0b475', '#c99a5e', '#f5d79a'],
    dusk: ['#5a2f2e', '#7a3e31', '#9a5236', '#7c4130', '#e8935a'],
    dawn: ['#4a3040', '#7a4a44', '#a8684a', '#8a5440', '#f0b070'],
    storm: ['#6a4428', '#7e5430', '#946438', '#7a5030', '#b88a58']
  };
  const FIRE = ['#ff6a1a', '#ffb43a', '#fff0a0'];
  const SAND = ['#e0b475', '#c99a5e', '#f5d79a', '#a87848'];

  /* ---------- 佈景 ---------- */
  const SETS = {};

  SETS.desert = {
    build(st, o, r) {
      const sky = o.sky || 'night', pal = DPAL[sky] || DPAL.night;
      skyGrad(SKY[sky] || SKY.night, 0, 58);
      if (sky === 'night') { starsAt(r, 70, 50, st.tw); moon(150, 15, 7, '#ece0c4', '#c8b896'); moon(129, 25, 3, '#cfc6b0', '#a49a84'); }
      if (sky === 'day') { disc(36, 16, 14, '#fff6d0', 0.2); disc(36, 16, 6, '#fff6d0'); }
      if (sky === 'dusk') { disc(o.sunX || 104, 49, 16, '#ffb066', 0.2); disc(o.sunX || 104, 49, 9, '#ffa860'); disc(o.sunX || 104, 49, 7, '#ffd08a'); }
      if (sky === 'dawn') { disc(96, 50, 18, '#ffd27a', 0.25); disc(96, 51, 10, '#ffd27a'); disc(96, 51, 8, '#fff0b8'); }
      if (sky === 'storm') { for (let i = 0; i < 6; i++) D(0, 10 + i * 8, W, 4, '#b88a58', 0.12); }
      const f1 = x => 47 + 3 * Math.sin(x * 0.045 + 1.3) + 2 * Math.sin(x * 0.11 + 0.4);
      fillBelow(f1, pal[0]); crest(f1, pal[4], 0.35, r);
      const f2 = x => 56 + 3 * Math.sin(x * 0.06 + 2.2) + 1.5 * Math.sin(x * 0.17 + 1);
      fillBelow(f2, pal[1]); crest(f2, pal[4], 0.6, r);
      const f3 = x => 63 + 1.5 * Math.sin(x * 0.05 + 0.3) + Math.sin(x * 0.21);
      fillBelow(f3, pal[2]);
      for (let y = 66; y < H; y += 3) for (let x = 0; x < W; x++) if ((x + y * 3) % 11 < 3) P(x, y, pal[3]);
      if (o.green) { for (let i = 0; i < 40; i++) { const x = r() * W, y = 60 + r() * 16; D(x, y, 4 + r() * 8, 2, '#4a7a3a', 0.6); } }
      if (o.camp) {
        R(158, 52, 30, 12, '#6a6a74'); R(156, 50, 34, 2, '#9a9aa4'); R(164, 46, 18, 4, '#7a7a84'); R(172, 40, 2, 6, '#9a9aa4');
        st.addLights('camp', [[162, 56], [168, 56], [176, 56], [182, 56], [173, 39, '#ff6a5a']], '#ffe08a');
      }
      if (o.rocks) { st.rockN = []; for (let x = 0; x < W; x++) st.rockN.push(r()); }
      st.ground = 66;
    },
    front(st, o, r) {
      const pal = DPAL[o.sky || 'night'] || DPAL.night;
      const f = x => 71 + 1.2 * Math.sin(x * 0.07 + 1.3) + 0.8 * Math.sin(x * 0.23);
      fillBelow(f, pal[3]); crest(f, pal[4], 0.5, r);
    },
    init(st, o) { st.parts = []; const n = o.sky === 'storm' ? 110 : 26; for (let i = 0; i < n; i++) st.parts.push({ x: Math.random() * W, y: 30 + Math.random() * 50, v: 0.6 + Math.random() * 1.4 }); },
    amb(st, o) {
      if (o.rocks) { // 屏障山（可被炸開）
        const b = st.breach || 0;
        for (let x = 110; x < 152; x++) {
          let top = 28 + Math.abs(Math.sin(x * 0.31)) * 8 + st.rockN[x] * 4 + (x < 116 ? (116 - x) * 4 : 0) + (x > 146 ? (x - 146) * 4 : 0);
          if (b > 0 && x > 122 && x < 138) top += b * (34 - Math.abs(x - 130) * 2);
          if (top < 66) { R(x, top, 1, 66 - top, '#2e211b'); P(x, top, '#5a4232'); if (x % 5 === 0) R(x, top + 6, 1, 3, '#3e2c22'); }
        }
      }
      if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.55 ? '#ffffff' : '#4a4a66');
    },
    over(st, o) {
      const storm = o.sky === 'storm', c = storm ? '#d8a868' : (o.sky === 'night' ? '#8a7a8a' : '#f5d79a');
      for (const p of st.parts) { p.x += p.v * (storm ? 3 : 0.8); p.y += Math.sin(st.t * 2 + p.v * 9) * 0.15; if (p.x > W) { p.x = -2; p.y = 30 + Math.random() * 50; } P(p.x, p.y, c); }
      if (storm) D(0, 0, W, H, '#a87040', 0.12);
    }
  };

  SETS.sea = {
    build(st, o, r) {
      const sky = o.sky || 'sea', stops = sky === 'sea' ? SKY.sea : (SKY[sky] || SKY.sea);
      skyGrad(stops, 0, 50);
      if (sky === 'night') starsAt(r, 60, 44, st.tw);
      if (sky === 'dusk' || sky === 'dawn') { disc(56, 49, 14, '#ffc070', 0.2); disc(56, 49, 7, '#ffd08a'); }
      const water = { sea: ['#3a6a80', '#2a566c', '#1e4458', '#16364a'], night: ['#141a30', '#10152a', '#0c1022', '#080b18'], dusk: ['#4a2e44', '#382438', '#281a2c', '#1c1422'], dawn: ['#4a3a5a', '#3a2e4a', '#2a2238', '#1e1a2c'], storm: ['#2a3a40', '#203038', '#18262e', '#121c22'] }[sky] || ['#2a566c', '#1e4458', '#16364a'];
      const wc = water.map(hexRGB);
      const img = g.getImageData(0, 0, W, H), d = img.data;
      for (let y = 50; y < H; y++) { const t = (y - 50) / 30 * (wc.length - 1); for (let x = 0; x < W; x++) { const c = wc[clamp(Math.floor(t + bay(x, y) - 0.5), 0, wc.length - 1)], k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; } }
      g.putImageData(img, 0, 0);
      if (sky === 'dusk' || sky === 'dawn') for (let y = 51; y < H; y++) D(50 - (y - 50) * 0.2, y, 12 + (y - 50) * 0.4, 1, '#f0a060', 0.4 - (y - 50) * 0.011);
      const cf = x => (x < 116 ? 99 : 34 + (x < 124 ? (124 - x) * 3 : 0) + Math.round(Math.sin(x * 0.5) * 0.8));
      fillBelow(cf, '#24242a', 116); for (let y = 38; y < H; y += 5) for (let x = 120; x < W; x++) if ((x * 7 + y) % 9 < 4) P(x, y, '#30303a');
      for (let x = 120; x < W; x++) { P(x, cf(x), '#4a6a42'); P(x, cf(x) + 1, '#2e4a30'); }
      if (o.fields) {
        for (let x = 124; x < 188; x += 2) { P(x, 32, '#3a5a34'); P(x, 31, x % 4 ? '#6a3a7a' : '#4a7a3a'); }
      } else {
        const x0 = o.pad ? 128 : 140;
        R(x0, 18, 18, 16, '#3a3a44'); R(x0 - 4, 22, 4, 12, '#34343e'); R(x0 + 18, 14, 4, 20, '#34343e');
        for (let i = 0; i < 18; i += 3) R(x0 + i, 16, 2, 2, '#3a3a44');
        R(x0 + 17, 12, 6, 2, '#44444e'); R(x0, 18, 18, 1, '#50505a');
        const lit = sky === 'night' || sky === 'dusk' || sky === 'dawn' || sky === 'storm';
        st.addLights('win', [[x0 + 4, 22], [x0 + 10, 22], [x0 + 4, 28], [x0 + 12, 28], [x0 + 19, 18], [x0 + 19, 24], [x0 - 2, 26]], '#ffd27a', lit ? 1 : 0.15);
      }
      if (o.pad) { R(158, 32, 30, 2, '#5a5a62'); st.addLights('pad', [[159, 31, '#ff5a4a'], [186, 31, '#ff5a4a']], '#ff5a4a'); st.lights.pad.forEach(l => (l.blink = 1)); }
      st.ground = 33;
    },
    init(st, o) { st.parts = []; for (let i = 0; i < 22; i++) st.parts.push({ x: Math.random() * W, y: 52 + Math.random() * 27, v: 0.2 + Math.random() * 0.5 }); },
    amb(st, o) {
      const lc = { sea: '#8ec4cc', night: '#3a4a70', dusk: '#b07080', dawn: '#c08a8a', storm: '#5a7078' }[o.sky || 'sea'] || '#8ec4cc';
      for (const p of st.parts) { p.x += p.v; if (p.x > 118) { p.x = -4; } R(p.x, p.y, 3, 1, lc); }
      if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.55 ? '#ffffff' : '#4a4a66');
    },
    over(st, o) { if (o.rain || o.sky === 'storm') { for (let i = 0; i < 40; i++) { const x = (i * 37 + st.t * 140) % (W + 20) - 10, y = (i * 23 + st.t * 220) % H; line(x, y, x - 1, y + 3, '#8aa0b0', 0.6); } } }
  };

  SETS.city = {
    build(st, o, r) {
      const sky = o.sky || 'night'; skyGrad(SKY[sky] || SKY.night, 0, 66);
      if (sky === 'night') starsAt(r, 50, 40, st.tw);
      if (sky === 'gold') { disc(150, 20, 14, '#fff0b0', 0.25); disc(150, 20, 7, '#fff4c8'); }
      const far = sky === 'night' ? '#14121e' : sky === 'gold' ? '#7a4e26' : '#5a6a7a', near = sky === 'night' ? '#0c0b14' : sky === 'gold' ? '#4a2e16' : '#3a4654';
      for (let x = 0; x < W;) { const w = 6 + Math.floor(r() * 9), h = 16 + Math.floor(r() * 26); R(x, 66 - h, w, h, far); if (r() < 0.3) R(x + w / 2 - 1, 66 - h - 5, 2, 5, far); x += w + 1; }
      const wins = [];
      for (let x = -2; x < W;) {
        const w = 8 + Math.floor(r() * 10), h = 8 + Math.floor(r() * 20);
        if (!(o.temple && x > 60 && x < 124)) { R(x, 66 - h, w, h, near); for (let yy = 66 - h + 2; yy < 64; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < 0.3) wins.push([xx, yy]); }
        x += w + 2;
      }
      st.addLights('win', wins, '#ffd27a', sky === 'night' ? 0.9 : 0.12);
      if (o.temple) {
        R(70, 44, 52, 22, '#241a14'); R(76, 34, 40, 10, '#2c2018'); R(84, 24, 24, 10, '#34261c'); R(92, 16, 8, 8, '#3c2c20');
        for (let i = 0; i < 5; i++) R(70 + i * 2, 62 + i, 52 - i * 4, 1, '#3a2c20');
        st.addLights('temple', [[96, 19], [95, 19], [97, 19], [96, 20]], '#ffcf7a', 1);
      }
      if (o.dome) { disc(96, 46, 18, '#b08a3a'); R(76, 46, 40, 20, '#8a6a2a'); R(95, 24, 2, 6, '#d8b25a'); }
      R(0, 66, W, 14, sky === 'night' ? '#1c1814' : '#3a2e24'); for (let y = 68; y < H; y += 3) R(0, y, W, 1, sky === 'night' ? '#241e18' : '#4a3a2c');
      st.ground = 70;
    },
    init(st, o) { st.parts = []; for (let i = 0; i < 6; i++) st.parts.push({ x: Math.random() * W, y: 8 + Math.random() * 26, v: (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.6) }); st.fwT = 0; },
    amb(st, o) {
      if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.6 ? '#ffffff' : '#3a3a55');
      for (const p of st.parts) { p.x += p.v; if (p.x > W + 4) p.x = -4; if (p.x < -4) p.x = W + 4; P(p.x, p.y, '#ffe08a'); P(p.x - Math.sign(p.v), p.y, '#8a6a3a'); }
      if (o.fireworks && st.t > st.fwT) { st.fwT = st.t + 0.8 + Math.random() * 1.2; st.addFx(FXF.burst(st, [20 + Math.random() * 150, 8 + Math.random() * 20, { n: 18, c: [['#ff8ad8', '#ffe08a', '#7fd0ff', '#9aff8a'][Math.floor(Math.random() * 4)], '#ffffff'], sp: 0.7, g: 0.02, life: 1.1 }])); }
    }
  };

  SETS.machine = {
    build(st, o, r) {
      skyGrad(SKY.machine, 0, 62);
      const eyes = [];
      const spire = (x, w, h, c, edge) => {
        for (let y = 62 - h; y < 62; y++) { const k = (y - (62 - h)) / h, ww = Math.max(1, Math.round(w * (0.35 + 0.65 * k))); R(x - ww / 2, y, ww, 1, c); P(x + ww / 2, y, edge); }
        for (let y = 62 - h + 4; y < 60; y += 6) R(x - 1, y, 3, 1, edge);
        eyes.push([x, 62 - h - 1]);
      };
      for (let i = 0; i < 9; i++) spire(8 + i * 22 + r() * 8, 8 + r() * 8, 18 + r() * 22, '#061117', '#0f4a56');
      for (let i = 0; i < 6; i++) spire(14 + i * 34 + r() * 10, 10 + r() * 8, 10 + r() * 16, '#03090c', '#1a9aad');
      st.addLights('eye', eyes, '#ff3344', 1); st.lights.eye.forEach(l => (l.pulse = 1));
      R(0, 62, W, 18, '#03080b');
      for (let k = 0; k < 7; k++) R(0, 62 + Math.round(Math.pow(k, 1.45)), W, 1, '#0c2f38');
      for (let x = -72; x <= 264; x += 24) line(96, 62, x, 80, '#0a2129');
      if (o.balcony) {
        R(52, 18, 22, 44, '#071216'); R(73, 18, 1, 44, '#1a9aad'); R(40, 40, 44, 2, '#1a9aad'); for (let x = 41; x < 84; x += 3) P(x, 38, '#1a9aad'); R(40, 42, 44, 1, '#0a2a30');
        st.addLights('eye', [[62, 24], [62, 30]], '#ff3344', 1);
      }
      if (o.arena) { ringD(96, 70, 44, '#1a9aad', 1, 0.16); ringD(96, 70, 34, '#0f5a66', 1, 0.16); }
      st.ground = 66;
    },
    init(st) { st.parts = []; for (let i = 0; i < 7; i++) st.parts.push({ a: Math.random() * 6, r: 20 + Math.random() * 60, y: 10 + Math.random() * 20, v: 0.2 + Math.random() * 0.4 }); },
    amb(st) {
      for (const p of st.parts) { p.a += p.v * STEP_DT; const x = 96 + Math.cos(p.a) * p.r, y = p.y + Math.sin(p.a * 2) * 3; P(x, y, '#ff3344'); }
      for (let i = 0; i < 6; i++) { const x = (i * 33 + 7) % W, y = 62 - ((st.t * 20 + i * 11) % 30); P(x, y, '#7fe8ff'); }
    }
  };

  function planet(px, py, pr, kind, r) {
    const K = {
      earth: ['#1c4a6e', '#2e6a3a', '#d8e8f0', '#6ab0e0'], red: ['#5a1c14', '#7a2c1a', '#9a4a2a', '#ff8a5a'],
      gas: ['#a8642e', '#c88444', '#7a4422', '#ffd08a'], green: ['#2a5a3a', '#3a7a4a', '#c8d8b0', '#9ad8b0'],
      sand: ['#b88450', '#d0a068', '#8a6038', '#f5d79a'], dead: ['#3a2a28', '#4a3632', '#2a1e1c', '#8a6a5a']
    }[kind] || ['#3a3a4a', '#4a4a5a', '#2a2a3a', '#8a8aa0'];
    disc(px, py, pr + 3, K[3], 0.15);
    for (let dy = -pr; dy <= pr; dy++) {
      const w = Math.round(Math.sqrt(Math.max(0, pr * pr - dy * dy))); const y = py + dy; if (y < 0 || y >= H) continue;
      for (let x = px - w; x <= px + w; x++) {
        if (x < 0 || x >= W) continue;
        let c = K[0];
        if (kind === 'gas') { const b = Math.sin(dy * 0.35 + Math.sin(x * 0.04) * 1.5); c = b > 0.5 ? K[1] : b < -0.6 ? K[2] : K[0]; }
        else { const n = Math.sin(x * 0.13 + dy * 0.07) + Math.sin(x * 0.05 - dy * 0.19) * 0.8; if (n > 0.7) c = K[1]; if (kind === 'earth' && Math.sin(x * 0.3 + dy * 0.5) > 0.9) c = K[2]; }
        const lx = (x - px) / pr, ly = dy / pr; if (lx + ly > 0.9 && bay(x, y) < (lx + ly - 0.9) * 1.4) c = '#05050a';
        P(x, y, c);
      }
    }
    ringD(px, py, pr, K[3], 0.5);
  }
  SETS.space = {
    build(st, o, r) {
      skyGrad(SKY.space, 0, H); starsAt(r, 150, H, st.tw);
      if (o.neb) for (let i = 0; i < 8; i++) disc(r() * W, r() * 50, 10 + r() * 16, o.neb, 0.12);
      if (o.planet) planet(o.px == null ? 96 : o.px, o.py == null ? 122 : o.py, o.pr || 60, o.planet, r);
      st.ground = 40;
    },
    amb(st) { if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.7 ? '#ffffff' : '#3a3a55'); }
  };

  SETS.shipyard = {
    build(st, o, r) {
      SETS.space.build(st, { planet: o.planet || 'sand', px: 30, py: 108, pr: 46 }, r);
      const gir = '#4a4e56', gl = '#6a707a';
      [[10, 54], [140, 184]].forEach(([a, b]) => {
        for (let x = a; x <= b; x += 22) R(x, 6, 2, 66, gir);
        for (let y = 8; y < 72; y += 12) { R(a, y, b - a + 2, 1, gl); line(a, y, b, y + 12, gir); }
      });
      st.addLights('yard', [[10, 6], [32, 6], [54, 6], [140, 6], [162, 6], [184, 6]], '#ff5a4a', 1); st.lights.yard.forEach(l => (l.blink = 1));
      st.ground = 40;
    },
    amb(st) {
      if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.7 ? '#ffffff' : '#3a3a55');
      if (Math.random() < 0.3) { const x = [12, 34, 56, 142, 164, 186][Math.floor(Math.random() * 6)], y = 8 + Math.floor(Math.random() * 5) * 12; P(x, y, '#fff0a0'); P(x + 1, y + 1, '#ffb43a'); }
    }
  };

  const PAL_P = {
    gold: { w: ['#140c06', '#22150a', '#2e1c0e', '#3a2414'], pil: '#6a4a2a', hl: '#a8804a', dk: '#3a2614', f1: '#24160c', f2: '#2e1c10', ban: '#7a2420' },
    dark: { w: ['#050407', '#0b080e', '#110d15', '#16121a'], pil: '#2a2430', hl: '#4a4252', dk: '#16121a', f1: '#0c0a10', f2: '#120e16', ban: '#3a1a2a' },
    green: { w: ['#060c08', '#0e1810', '#142018', '#1a2a1e'], pil: '#3a5a3e', hl: '#6a8a5a', dk: '#22382a', f1: '#101a12', f2: '#16221a', ban: '#6a5a2a' },
    red: { w: ['#080203', '#140608', '#200a0c', '#2a0c10'], pil: '#4a1a1e', hl: '#7a2a2a', dk: '#2a0c10', f1: '#140406', f2: '#1c080a', ban: '#8a1a1a' },
    blue: { w: ['#05070c', '#0a0e18', '#101626', '#141a2a'], pil: '#2a3a5a', hl: '#4a6a8a', dk: '#18223a', f1: '#0a0e16', f2: '#0e1420', ban: '#2a4a7a' }
  };
  SETS.palace = {
    build(st, o, r) {
      const p = PAL_P[o.c || 'gold'] || PAL_P.gold;
      skyGrad(p.w, 0, 60);
      st.win = [];
      if (o.window) {
        const night = o.window !== 'day';
        [34, 146].forEach(wx => {
          R(wx, 10, 14, 30, night ? '#070816' : '#8ab0cc'); R(wx + 1, 8, 12, 2, night ? '#070816' : '#8ab0cc'); R(wx + 3, 7, 8, 1, night ? '#070816' : '#8ab0cc');
          if (night) for (let i = 0; i < 6; i++) P(wx + 1 + r() * 12, 9 + r() * 28, r() > 0.5 ? '#ffffff' : '#7a7a9a'); else D(wx, 26, 14, 14, '#c8d8c0', 0.6);
          R(wx + 6, 7, 1, 33, p.pil); R(wx - 1, 40, 16, 2, p.hl); R(wx - 1, 9, 1, 31, p.pil); R(wx + 14, 9, 1, 31, p.pil);
          st.win.push([wx, 10, 14, 30]);
        });
      } else if (!o.noBanner) {
        [[36, 6], [148, 6]].forEach(([x, y]) => { R(x, y, 10, 24, p.ban); for (let i = 0; i < 10; i += 2) P(x + i, y + 24, p.ban); R(x + 4, y + 8, 2, 6, p.hl); });
      }
      [14, 58, 134, 178].forEach(x => {
        R(x - 4, 4, 8, 58, p.pil); R(x - 4, 4, 1, 58, p.hl); R(x + 3, 4, 1, 58, p.dk); R(x - 5, 3, 10, 3, p.hl); R(x - 5, 58, 10, 4, p.hl);
      });
      st.addLights('torch', [[14, 22], [58, 22], [134, 22], [178, 22]], '#ffb43a', 1); st.lights.torch.forEach(l => (l.flick = 1));
      if (o.crowd) {
        R(19, 32, 34, 1, p.hl); R(139, 32, 34, 1, p.hl); R(63, 26, 66, 1, p.hl);
        const cl = []; for (let x = 21; x < 52; x += 4) cl.push([x, 30]); for (let x = 141; x < 172; x += 4) cl.push([x, 30]); for (let x = 66; x < 128; x += 5) cl.push([x, 24]);
        st.addLights('crowd', cl, '#ffcf7a', 0.2);
      }
      if (o.throne) {
        R(74, 58, 44, 4, p.hl); R(80, 54, 32, 4, p.pil); R(90, 40, 12, 14, p.dk); R(88, 34, 16, 8, p.ban); R(88, 34, 16, 1, '#f2c25a'); R(89, 46, 14, 2, p.hl);
        if (!o.window) { R(90, 6, 12, 24, p.ban); R(95, 10, 2, 12, '#f2c25a'); }
      }
      for (let y = 62; y < H; y++) R(0, y, W, 1, Math.floor((y - 62) / 3) % 2 ? p.f1 : p.f2);
      for (let x = -48; x <= 240; x += 24) line(96, 62, x, 80, p.f2);
      R(0, 62, W, 1, p.hl);
      st.ground = 70;
    },
    init(st) { st.parts = []; for (let i = 0; i < 14; i++) st.parts.push({ x: Math.random() * W, y: Math.random() * 60, v: 0.05 + Math.random() * 0.1 }); },
    amb(st, o) { if (o.window) for (const p of st.parts) { p.y += p.v; p.x += Math.sin(st.t + p.y) * 0.05; if (p.y > 62) p.y = 6; D(p.x, p.y, 1, 1, '#ffe8b0', 0.5); } }
  };

  const PAL_C = {
    warm: { w: ['#0c0804', '#140c06', '#1e140c', '#26180e'], ln: '#2e1e12', fl: '#1a120a', hl: '#6a4a2a', dk: '#2e1e12', lamp: '#ffcf8a' },
    cold: { w: ['#040608', '#080c10', '#0e141a', '#121a20'], ln: '#1a242c', fl: '#0c1014', hl: '#4a5a66', dk: '#1a242c', lamp: '#bfe8ff' },
    purple: { w: ['#0a0610', '#120a1a', '#1c1226', '#24182e'], ln: '#30223e', fl: '#160e1c', hl: '#6a5a7a', dk: '#30223e', lamp: '#d8b0ff' },
    teal: { w: ['#030808', '#061010', '#0c1a1a', '#102222'], ln: '#183030', fl: '#0a1414', hl: '#4a7a74', dk: '#183030', lamp: '#a8fff0' }
  };
  SETS.chamber = {
    build(st, o, r) {
      const p = PAL_C[o.c || 'warm'] || PAL_C.warm;
      skyGrad(p.w, 0, 60);
      for (let x = 12; x < W; x += 28) R(x, 4, 1, 56, p.ln); R(0, 14, W, 1, p.ln); R(0, 50, W, 1, p.ln);
      if (o.window) { R(70, 10, 52, 22, '#04040c'); starsAt(r, 16, 22, null, 71, 121); for (let i = 0; i < 16; i++) P(71 + r() * 50, 11 + r() * 20, '#9a9ab8'); R(69, 9, 54, 1, p.hl); R(69, 32, 54, 2, p.hl); R(69, 9, 1, 24, p.hl); R(122, 9, 1, 24, p.hl); R(95, 10, 1, 22, p.dk); }
      R(0, 60, W, 20, p.fl); for (let y = 63; y < H; y += 4) R(0, y, W, 1, p.dk); R(0, 60, W, 1, p.hl);
      if (o.lamp != null) {
        const lx = o.lamp; R(lx, 0, 1, 6, p.ln); R(lx - 2, 6, 5, 2, p.hl);
        for (let y = 9; y < 66; y++) { const w = (y - 8) * 0.55; D(lx - w, y, 2 * w + 1, 1, p.lamp, 0.09); }
        st.addLights('lamp', [[lx, 8]], p.lamp, 1);
      }
      const tx = o.table != null ? o.table : o.desk;
      if (tx != null) { R(tx - 16, 57, 32, 2, p.hl); R(tx - 14, 59, 2, 7, p.dk); R(tx + 12, 59, 2, 7, p.dk); }
      st.ground = 66;
    }
  };

  SETS.jungle = {
    build(st, o, r) {
      const pu = (o.c || 'purple') === 'purple';
      const p = pu ? { sky: SKY.purple, c1: '#2a1238', c3: '#3e1a4e', c4: '#140818', tr: '#1e0e26', w: '#2a1a4a', wl: '#7a5aaa', hl: '#5a2a6a' }
        : { sky: ['#030a06', '#061409', '#0a200f', '#0e2a14'], c1: '#14301a', c3: '#1e4424', c4: '#08140a', tr: '#0e2012', w: '#123a3a', wl: '#4a8a7a', hl: '#2e5a30' };
      st.jc = pu ? '#ff8ad8' : '#c8ff6a';
      skyGrad(p.sky, 0, 64);
      for (let i = 0; i < 18; i++) disc(r() * W, 14 + r() * 18, 7 + r() * 8, p.c1);
      for (let i = 0; i < 11; i++) { const x = r() * W; R(x, 18, 2 + Math.floor(r() * 3), 48, p.tr); }
      for (let i = 0; i < 13; i++) { const x = r() * W, y = 4 + r() * 14, rr = 6 + r() * 7; disc(x, y, rr, p.c3); for (let k = 0; k < 6; k++) P(x - rr / 2 + r() * rr, y - rr / 2 + r() * 2, p.hl); }
      R(0, 64, W, 16, p.c4);
      if (o.pool) for (let dy = -3; dy <= 3; dy++) { const w = Math.round(30 * Math.sqrt(1 - Math.pow(dy / 3.6, 2))); R(96 - w, 70 + dy, 2 * w, 1, p.w); }
      if (o.pool) for (let i = 0; i < 12; i++) P(70 + r() * 52, 68 + r() * 5, p.wl);
      st.ground = 66;
    },
    front(st, o) { const c = (o.c || 'purple') === 'purple' ? '#0a030e' : '#030803'; disc(4, 82, 15, c); disc(188, 84, 17, c); disc(16, 86, 10, c); },
    init(st) { st.parts = []; for (let i = 0; i < 22; i++) st.parts.push({ x: Math.random() * W, y: 20 + Math.random() * 46, ph: Math.random() * 6 }); },
    amb(st) { for (const p of st.parts) { p.ph += 0.05; p.x += Math.sin(p.ph) * 0.2; p.y += Math.cos(p.ph * 0.7) * 0.15; if (Math.sin(p.ph * 2) > -0.2) P(p.x, p.y, st.jc); } }
  };

  SETS.marsh = {
    build(st, o, r) {
      const sky = o.sky || 'dusk'; skyGrad(SKY[sky] || SKY.dusk, 0, 56);
      if (sky === 'night') starsAt(r, 40, 40, st.tw);
      const tree = sky === 'night' ? '#0c0c14' : '#2a1626';
      fillBelow(x => 47 + 2 * Math.sin(x * 0.2) + Math.abs(Math.sin(x * 0.7)) * 2, tree);
      const wc = ['#141420', '#0f0f18', '#0a0a12'].map(hexRGB), img = g.getImageData(0, 0, W, H), d = img.data;
      for (let y = 55; y < H; y++) for (let x = 0; x < W; x++) { const c = wc[clamp(Math.floor((y - 55) / 25 * 2 + bay(x, y)), 0, 2)], k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; }
      g.putImageData(img, 0, 0);
      R(98, 50, 86, 6, '#1e1c18');
      R(104, 40, 30, 10, '#36302c'); R(102, 38, 34, 2, '#5a4a3a'); R(140, 36, 24, 14, '#36302c'); R(138, 34, 28, 2, '#5a4a3a'); R(166, 26, 6, 24, '#36302c'); R(165, 24, 8, 2, '#5a4a3a');
      st.addLights('win', [[108, 44], [114, 44], [120, 44], [126, 44], [144, 40], [150, 40], [156, 40], [168, 30]], '#ffcf7a', 0.9);
      fillBelow(x => (x < 94 ? 60 + Math.sin(x * 0.2) : 99), '#1c1812', 0, 96);
      R(30, 61, 56, 1, '#5a4a38'); for (let x = 32; x < 86; x += 9) R(x, 62, 1, 5, '#3a2e22');
      st.ground = 61;
    },
    front(st, o, r) { for (let x = 0; x < W; x += 2 + Math.floor(r() * 4)) { const h = 5 + r() * 9; line(x, 80, x + (r() - 0.5) * 3, 80 - h, '#16140e'); } },
    init(st) { st.parts = [0, 1, 2].map(i => ({ x: i * 70, y: 48 + i * 7, v: 0.1 + i * 0.05 })); },
    amb(st) {
      if (st.tw) for (const s of st.tw) P(s.x, s.y, Math.sin(st.t * s.sp + s.ph) > 0.55 ? '#ffffff' : '#3a3a55');
      for (const l of (st.lights.win || [])) if (l.on > 0.3) D(l.x, 57 + ((l.x * 3) % 5), 1, 5 + Math.round(Math.sin(st.t * 3 + l.x) * 2), l.c, 0.35 * l.on);
      for (const m of st.parts) { m.x += m.v; if (m.x > W) m.x = -80; D(m.x, m.y, 80, 3, '#9a9ab4', 0.16); }
    }
  };

  SETS.underground = {
    build(st, o, r) {
      skyGrad(['#030305', '#07080d', '#0c0e16', '#121520'], 0, 64);
      for (let x = 0; x < W; x++) R(x, 0, 1, 3 + Math.round((Math.sin(x * 0.4) + 1) * 2), '#020203');
      const lights = [];
      for (let i = 0; i < 9; i++) {
        const x = 8 + i * 21 + Math.floor(r() * 6), w = 8 + Math.floor(r() * 6), h = 12 + Math.floor(r() * 20);
        R(x, 0, w, h, '#1a1c26'); R(x, 0, 1, h, '#2a2e3a'); R(x + 2, h, w - 4, 2, '#1a1c26'); R(x + 3, h + 2, w - 6, 2, '#1a1c26');
        for (let y = 4; y < h - 1; y += 3) for (let xx = x + 2; xx < x + w - 1; xx += 2) if (r() < 0.35) lights.push([xx, y]);
      }
      for (let i = 0; i < 10; i++) { const x = Math.floor(r() * W), w = 7 + Math.floor(r() * 8), h = 6 + Math.floor(r() * 14); R(x, 64 - h, w, h, '#14161e'); for (let y = 64 - h + 2; y < 63; y += 3) if (r() < 0.5) lights.push([x + 2, y]); }
      R(0, 46, W, 1, '#2a2e3a'); for (let x = 20; x < W; x += 40) R(x, 47, 1, 17, '#1e212c');
      st.addLights('cl', lights, o.red ? '#ff4a3a' : '#ffcf7a', 0.9);
      R(0, 64, W, 16, '#0c0d12'); for (let y = 66; y < H; y += 3) R(0, y, W, 1, '#12141a');
      st.ground = 64;
    },
    amb(st, o) { if (o.red && !st.calm) D(0, 0, W, H, '#ff2a1a', 0.06 + 0.05 * Math.sin(st.t * 6)); }
  };

  SETS.sietch = {
    build(st, o, r) {
      skyGrad(SKY.cave, 0, 64);
      for (let y = 2; y < 64; y += 4) for (let x = 0; x < W; x++) if (Math.sin(x * 0.05 + y * 1.7) > 0.35) P(x, y, '#2a1a10');
      for (let y = 6; y < 64; y++) { const t = (y - 6) / 58, w = Math.round(46 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t, 2)))); R(96 - w, y, 2 * w, 1, '#0c0705'); }
      R(0, 64, W, 16, '#3a2616'); for (let y = 66; y < H; y += 3) R(0, y, W, 1, '#2e1e12');
      R(30, 67, 30, 3, '#6a2a20'); R(30, 68, 30, 1, '#8a4a2a'); R(128, 68, 36, 3, '#2a4a5a'); R(128, 69, 36, 1, '#4a6a7a');
      st.addLights('glb', [[30, 18], [70, 12], [122, 14], [164, 20]], o.blue ? '#7fc0ff' : '#ffcf7a', 1); st.lights.glb.forEach(l => (l.bob = 1, l.big = 1));
      st.ground = 68;
    }
  };

  SETS.ruins = {
    build(st, o, r) {
      const sky = o.sky || 'red'; skyGrad(SKY[sky] || SKY.red, 0, 62);
      for (let x = 0; x < W;) { const w = 6 + Math.floor(r() * 10), h = 10 + Math.floor(r() * 18); R(x, 62 - h, w, h, '#1a0a0a'); for (let i = 0; i < w; i++) if (r() < 0.5) R(x + i, 62 - h - 1 - Math.floor(r() * 3), 1, 3, '#1a0a0a'); x += w + 4 + Math.floor(r() * 8); }
      [20, 44, 150, 174].forEach(x => { const top = 18 + Math.floor(r() * 18); R(x, top, 6, 66 - top, '#120606'); R(x, top, 1, 66 - top, '#3a1a16'); for (let i = 0; i < 6; i++) if (r() < 0.6) P(x + i, top - 1, '#120606'); });
      R(0, 62, W, 18, '#1c0c0a'); for (let i = 0; i < 30; i++) { const x = r() * W, y = 63 + r() * 16; R(x, y, 2 + r() * 6, 1, '#3a1612'); }
      st.ground = 66;
    },
    init(st) { st.parts = []; for (let i = 0; i < 18; i++) st.parts.push({ x: Math.random() * W, y: Math.random() * 66, v: 0.1 + Math.random() * 0.3, e: Math.random() < 0.5 }); },
    amb(st) {
      for (const p of st.parts) { p.y -= p.v; p.x += Math.sin(st.t + p.y * 0.1) * 0.1; if (p.y < 0) { p.y = 66; p.x = Math.random() * W; } if (p.e) P(p.x, p.y, '#ff8a3a'); else D(p.x, p.y, 3, 2, '#5a4a4a', 0.35); }
    }
  };

  SETS.river = {
    build(st, o, r) {
      skyGrad(SKY.green, 0, 50);
      for (let i = 0; i < 5; i++) { const x = r() * W, y = 6 + r() * 16; disc(x, y, 5, '#ffffff', 0.35); disc(x + 6, y + 1, 4, '#ffffff', 0.35); }
      fillBelow(x => 38 + 6 * Math.sin(x * 0.03 + 1) + 3 * Math.sin(x * 0.09), '#5a7a5a');
      fillBelow(x => 47 + 4 * Math.sin(x * 0.05 + 2) + 2 * Math.sin(x * 0.13), '#3e6a42');
      for (let i = 0; i < 40; i++) { const x = r() * W, y = 46 + r() * 12; disc(x, y, 1.5, '#2a4e2e'); }
      R(0, 58, W, 6, '#3a5a32'); R(0, 63, W, 1, '#6a8a5a');
      R(0, 64, W, 16, '#2a5a7a'); for (let y = 66; y < H; y += 3) for (let x = 0; x < W; x++) if ((x + y * 5) % 13 < 3) P(x, y, '#3a6a8a');
      st.ground = 62;
    },
    amb(st) { for (let i = 0; i < 14; i++) { const x = (i * 29 + st.t * 6) % W, y = 65 + (i * 7) % 14; P(x, y, '#bfe8ff'); } }
  };

  SETS.islands = {
    build(st, o, r) {
      skyGrad(['#3a76a8', '#6aa4c8', '#a8d4e0', '#d8ecea'], 0, 48);
      disc(150, 14, 12, '#fff8d8', 0.2); disc(150, 14, 5, '#fffbe8');
      const wc = ['#2a8aa8', '#1f7698', '#186888', '#125a78'].map(hexRGB), img = g.getImageData(0, 0, W, H), d = img.data;
      for (let y = 48; y < H; y++) for (let x = 0; x < W; x++) { const c = wc[clamp(Math.floor((y - 48) / 32 * 3 + bay(x, y) - 0.5), 0, 3)], k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; }
      g.putImageData(img, 0, 0);
      const palm = (x, y) => { line(x, y, x + 2, y - 10, '#6a4a2a'); [[-5, 2], [5, 1], [-3, -2], [4, -2]].forEach(([dx, dy]) => line(x + 2, y - 10, x + 2 + dx, y - 10 + dy + 2, '#3a7a3a')); };
      [[26, 52, 12], [170, 50, 16]].forEach(([x, y, w]) => { for (let dy = 0; dy < 3; dy++) R(x - w + dy * 2, y + dy, 2 * w - dy * 4, 1, '#e0c88a'); palm(x, y); });
      for (let dy = 0; dy < 6; dy++) R(44 + dy * 2, 60 + dy, 104 - dy * 4, 1, dy < 2 ? '#f0d8a0' : '#d8b87a');
      R(50, 48, 2, 12, '#6a4a2a'); R(140, 48, 2, 12, '#6a4a2a'); R(50, 48, 92, 1, '#a88a5a');
      st.ground = 62;
    },
    init(st) { st.parts = []; for (let i = 0; i < 18; i++) st.parts.push({ x: Math.random() * W, y: 50 + Math.random() * 29, v: 0.2 + Math.random() * 0.3 }); },
    amb(st) {
      for (const p of st.parts) { p.x += p.v; if (p.x > W) p.x = -4; if (p.y > 58 && p.x > 40 && p.x < 152) continue; R(p.x, p.y, 3, 1, '#a8e0e8'); }
      for (let i = 0; i < 2; i++) { const x = (st.t * 12 + i * 90) % (W + 20) - 10, y = 18 + i * 8 + Math.sin(st.t * 2 + i) * 2, f = Math.floor(st.t * 4 + i) % 2; P(x, y, '#ffffff'); P(x - 1, y - f, '#ffffff'); P(x + 1, y - f, '#ffffff'); }
    }
  };

  SETS.noship = {
    build(st, o, r) {
      skyGrad(['#080b10', '#0c1016', '#10151c', '#141a22'], 0, 62);
      R(40, 8, 112, 32, '#020207'); st.ws = []; for (let i = 0; i < 40; i++) st.ws.push({ x: 40 + r() * 112, y: 9 + r() * 30, b: r() });
      R(39, 7, 114, 1, '#3a4450'); R(39, 40, 114, 2, '#3a4450'); R(39, 7, 1, 35, '#3a4450'); R(152, 7, 1, 35, '#3a4450'); R(95, 8, 2, 32, '#1a2028');
      [16, 26, 166, 176].forEach(x => R(x, 0, 3, 62, '#1a2028'));
      R(0, 62, W, 18, '#0c1014'); for (let y = 64; y < H; y += 4) R(0, y, W, 1, '#141c24'); for (let x = 0; x < W; x += 16) line(x, 62, x + (x - 96) * 0.3, 80, '#141c24');
      st.ground = 66;
    },
    amb(st) {
      for (const s of st.ws) { s.x -= 0.15 + s.b * 0.3; if (s.x < 41) s.x = 151; P(s.x, s.y, s.b > 0.7 ? '#ffffff' : '#7a7a9a'); }
      R(0, 61, W, 1, Math.sin(st.t * 2) > 0 ? '#1f6a7a' : '#174e5a');
    }
  };

  SETS.memory = {
    build(st, o, r) {
      skyGrad(SKY.void, 0, H);
      const c = o.c || '#6f8fd8';
      [[28, 24, 0.12, 2], [38, 17, 0.18, 3], [50, 12, 0.26, 4], [62, 8, 0.34, 5]].forEach(([y, n, a, s]) => {
        for (let i = 0; i < n; i++) { const x = 8 + (i + 0.5) * (176 / n) + (r() - 0.5) * 4; D(x - s / 2, y - s * 2, s, s * 2, c, a); D(x - s / 4, y - s * 2 - s / 2 - 1, s / 2 + 1, s / 2 + 1, c, a); }
      });
      D(0, 66, W, 1, c, 0.35);
      st.ground = 66;
    },
    init(st) { st.parts = []; for (let i = 0; i < 26; i++) st.parts.push({ x: Math.random() * W, y: Math.random() * H, v: 0.05 + Math.random() * 0.15 }); },
    amb(st) { for (const p of st.parts) { p.y -= p.v; if (p.y < 0) { p.y = H; p.x = Math.random() * W; } P(p.x, p.y, p.v > 0.15 ? '#bfe0ff' : '#4a6aa8'); } }
  };

  SETS.tanks = {
    build(st, o, r) {
      SETS.chamber.build(st, { c: 'cold' }, r);
      R(60, 6, 72, 22, '#02030a'); starsAt(r, 24, 22, null, 61, 131); for (let i = 0; i < 20; i++) P(61 + r() * 70, 7 + r() * 20, '#8a8aaa');
      R(59, 5, 74, 1, '#4a5a66'); R(59, 28, 74, 2, '#4a5a66'); R(59, 5, 1, 24, '#4a5a66'); R(132, 5, 1, 24, '#4a5a66');
      st.ground = 64;
    }
  };

  /* ---------- 角色精靈 ---------- */
  const FIG = {
    stand: ['.hhh.', '.hfh.', '.hfh.', 'rrrrr', 'rrarr', 'rrrrr', '.rrr.', '.rrr.', '.rrr.', '.r.r.'],
    walk1: ['.hhh.', '.hfh.', '.hfh.', 'rrrrr', 'rrarr', 'rrrrr', '.rrr.', '.rrr.', '.r.r.', 'r...r'],
    walk2: ['.hhh.', '.hfh.', '.hfh.', 'rrrrr', 'rrarr', 'rrrrr', '.rrr.', '.rrr.', '.rrr.', '..rr.'],
    kneel: ['.hhh.', '.hfh.', '.hfh.', 'rrrrr', 'rrarr', 'rrrrr', 'rrrrr'],
    arms: ['.hhh.', 'rhfhr', 'rhfhr', 'rrrrr', '.rar.', '.rrr.', '.rrr.', '.rrr.', '.rrr.', '.r.r.'],
    lie: ['hhrrrrrrr.', 'hfrrarrrrr', 'hhrrrrrrr.']
  };
  const KID = {
    stand: ['hhh', 'hfh', 'rrr', 'rar', 'rrr', 'rrr', 'r.r'],
    walk1: ['hhh', 'hfh', 'rrr', 'rar', 'rrr', '.r.', 'r.r'],
    walk2: ['hhh', 'hfh', 'rrr', 'rar', 'rrr', 'rr.', '.rr'],
    kneel: ['hhh', 'hfh', 'rrr', 'rar', 'rrr'],
    arms: ['hhh', 'hfh', 'rrr', 'rar', 'rrr', 'rrr', 'r.r'],
    lie: ['hhrrrr', 'hfrarr', 'hhrrrr']
  };
  const ROBOT = ['.mmm.', '.mem.', '.mmm.', '..d..', 'mmmmm', 'm.m.m', 'm.m.m', '.mmm.', '.m.m.', '.m.m.'];
  const SHIP = ['..cc....', 'eccccccw', 'eddddccc', '..dd....'];
  const VAR = {
    fremen: { h: '#5e4532', f: '#2a1a12', r: '#7e5e40', a: '#4a3424', e: '#4aa0ff' },
    noble: { h: '#3a2618', f: '#d8a47a', r: '#2c4a5e', a: '#d8b25a' },
    lady: { h: '#7a3a20', f: '#e0b08a', r: '#4a3a5e', a: '#d8b25a' },
    sister: { h: '#2a2230', f: '#6a5658', r: '#3a3042', a: '#8a7a98' },
    imperial: { h: '#c89a3a', f: '#e0b08a', r: '#8a2a24', a: '#f2c25a' },
    soldier: { h: '#3a3a40', f: '#c89a7a', r: '#4a4a52', a: '#8a8a92' },
    dark: { h: '#2a2a30', f: '#c8b8a8', r: '#3a3a42', a: '#8a2a2a' },
    worker: { h: '#4a3a2a', f: '#b88a6a', r: '#6a5a46', a: '#8a7a5a' },
    matre: { h: '#6a1a2a', f: '#d8a8a0', r: '#9a2a3a', a: '#f2c25a' },
    ghost: { h: '#9ab8ff', f: '#dfe8ff', r: '#6f8fd8', a: '#bfe0ff' },
    metal: { h: '#8a96a2', f: '#c8d4dc', r: '#6a7682', a: '#7fe8ff', e: '#7fe8ff' },
    shadow: { h: '#0c0a0c', f: '#1a1418', r: '#100c10', a: '#2a1a2a', e: '#7a5a9a' },
    green: { h: '#2a3a22', f: '#c8a07a', r: '#3a5a32', a: '#a8c060' },
    blue: { h: '#2a3a5a', f: '#d0a888', r: '#3a5a8a', a: '#9ad8ff' },
    faceless: { h: '#b8b8c0', f: '#d0d0d8', r: '#8a8a94', a: '#a0a0a8' },
    robot: { m: '#8a949e', d: '#4a525a', e: '#7fe8ff' },
    robotR: { m: '#6a6e74', d: '#3a3e44', e: '#ff3b3b' },
    robotOff: { m: '#5a6068', d: '#33383e', e: '#202428' },
    human: { c: '#9aa4ae', d: '#5a646e', w: '#7fd0ff', e: '#7fd0ff' },
    machine: { c: '#3a3e44', d: '#24282c', w: '#ff3b3b', e: '#ff3b3b' },
    imperialS: { c: '#d8a040', d: '#8a5a20', w: '#fff0c0', e: '#ffe08a' },
    matreS: { c: '#8a2a3a', d: '#4a1420', w: '#ff8a8a', e: '#ff8a8a' },
    guild: { c: '#8a7a66', d: '#4a3e34', w: '#ffb066', e: '#ffb066' }
  };
  function spr(rows, x, y, map, s, a, flip, only) {
    s = s || 1; const h = rows.length, w = rows[0].length, ox = Math.round(x - (w * s) / 2), oy = Math.round(y - h * s);
    for (let j = 0; j < h; j++) {
      const row = rows[j];
      for (let i = 0; i < w; i++) {
        const ch = row[flip ? w - 1 - i : i]; if (ch === '.') continue;
        const c = only || map[ch]; if (!c) continue;
        const px = ox + i * s, py = oy + j * s;
        if (a < 1 && bay(px, py) >= a) continue;
        g.fillStyle = c; g.fillRect(px, py, s, s);
      }
    }
    return { ox, oy, w, h };
  }

  function drawWorm(st, w) {
    const sand = w.y, dir = w.dir || 1, B = '#6a4a30', RG = '#a07a4c', SH = '#4a3220', HL = '#b8905c';
    if (w.mode === 'mound') {
      for (let i = -10; i <= 10; i++) { const hh = Math.round(3.4 * Math.cos(i / 10 * 1.57)); R(w.x + i, sand - hh - 2, 1, hh + 2, i * dir > 4 ? '#f0cf8e' : '#c9965c'); }
      if (Math.random() < 0.6) P(w.x + dir * 11, sand - 2 - Math.random() * 3, '#f5d79a');
    } else if (w.mode === 'rise') {
      const hgt = Math.max(0, w.h) * 44, top = sand - hgt, rr = 7;
      for (let y = Math.floor(sand); y > top; y--) {
        const k = (sand - y) / Math.max(1, hgt), sx = Math.round(Math.sin((sand - y) * 0.08 + st.t * 2) * 2 * w.h * (w.sway ? 2 : 1)), ww = Math.round(rr - k * 1.5);
        R(w.x - ww + sx, y, ww * 2 + 1, 1, B); P(w.x - ww + sx, y, SH); P(w.x + ww + sx, y, HL);
        if (Math.floor(sand - y + st.t * 6) % 5 === 0) R(w.x - ww + sx + 1, y, ww * 2 - 1, 1, RG);
      }
      if (hgt > 3) {
        const sx = Math.round(Math.sin(hgt * 0.08 + st.t * 2) * 2 * w.h * (w.sway ? 2 : 1));
        disc(w.x + sx, top, rr - 1, '#1a0e08'); disc(w.x + sx, top, rr - 3, '#3a1a0c'); disc(w.x + sx, top, 1.5, '#ff9a3a', 0.6);
        for (let i = 0; i < 14; i++) { const an = i / 14 * 6.28; if (i % 2) P(w.x + sx + Math.cos(an) * (rr - 1.5), top + Math.sin(an) * (rr - 1.5) * 0.8, '#e8d8b8'); }
      }
    } else if (w.mode === 'back') {
      const len = w.len || 80, hh = 8 * Math.max(0, w.h);
      for (let i = 0; i < len; i++) {
        const x = w.x - dir * i; if (x < -2 || x > W + 2) continue;
        const k = i / len, top = sand - hh * (i < 8 ? 0.7 + i * 0.04 : 1 - k * 0.6) + Math.sin(i * 0.12 - st.t * 6) * 0.8;
        const c = Math.floor(i + st.t * 8) % 6 === 0 ? RG : B;
        R(x, top, 1, sand - top + 1, c); P(x, top, HL);
      }
      if (hh > 2) { R(w.x + dir, sand - hh * 0.7 - 1, 2 * dir, hh * 0.7 + 1, '#1a0e08'); P(w.x + dir * 2, sand - hh * 0.5, '#e8d8b8'); P(w.x + dir * 2, sand - 1, '#e8d8b8'); }
      if (w.rider) { for (let k = 0; k < (w.rider === true ? 1 : w.rider); k++) spr(KID.stand, w.x - dir * (12 + k * 9), sand - hh + 1, VAR.fremen, 1, 1); }
      if (hh > 1) for (let i = 0; i < 3; i++) P(w.x + dir * (3 + Math.random() * 4), sand - Math.random() * 4, '#f5d79a');
    }
  }
  function wormTop(w, off) { if (w.mode !== 'back') return w.y - 8; const hh = 8 * Math.max(0, w.h); return w.y - hh + 1; }

  function drawActor(st, a) {
    if (a.a <= 0 && !a.noise) return;
    const t = st.t, al = a.a;
    let x = a.x, y = a.y;
    if (a.ride) { const w = st.get(a.ride); if (w) { x = w.x + (a.rx || -12) * (w.dir || 1); y = wormTop(w); a.x = x; a.y = y; } }
    switch (a.type) {
      case 'fig': case 'kid': {
        const set = a.type === 'kid' ? KID : FIG; let pose = a.pose || 'stand';
        let rows = set[pose] || set.stand;
        if (pose === 'stand' && a.mv) rows = Math.floor(t * 7) % 2 ? set.walk1 : set.walk2;
        if (a.sway) x += Math.round(Math.sin(t * 3 + a.ph) * 1.5);
        const map = VAR[a.v] || VAR.worker, s = a.s || 1;
        if (pose !== 'lie' && !a.ride && al > 0.5 && !a.fly) D(x - 3 * s, y, 7 * s, 1, '#000000', 0.35);
        if (a.trail && a.hist) a.hist.forEach((hp, i) => spr(rows, hp[0], hp[1], map, s, (i + 1) / a.hist.length * 0.4, a.flip, '#9ad8ff'));
        if (a.shield) { disc(x, y - 5 * s, 8 * s, '#7fd0ff', 0.12); ringD(x, y - 5 * s, 8 * s, '#9ad8ff', 0.55 + 0.25 * Math.sin(t * 9)); }
        const b = spr(rows, x, y, map, s, al, a.flip);
        if (pose !== 'lie' && (a.eyes || map.e) && al > 0.5) R(b.ox + (b.w >> 1) * s, b.oy + s, s, s, a.eyes || map.e);
        if (a.torch && pose !== 'lie') { R(b.ox + b.w * s, b.oy + 3 * s, 1, 4, '#5a3a1a'); P(b.ox + b.w * s, b.oy + 2 * s, FIRE[Math.floor(t * 12) % 3]); P(b.ox + b.w * s, b.oy + 1 * s, Math.random() < 0.5 ? '#ffb43a' : '#fff0a0'); }
        if (a.chain) { R(b.ox, b.oy + 4 * s, b.w * s, 1, '#9a9aa4'); }
        if (a.gloss) for (let k = 0; k < 3; k++) P(b.ox + Math.floor(Math.random() * b.w) * s, b.oy + Math.floor(Math.random() * b.h) * s, '#8a6aa8');
        if (a.noise) for (let k = 0; k < 24; k++) P(b.ox + Math.random() * b.w * s, b.oy + Math.random() * b.h * s, ['#ffffff', '#9ad8ff', map.r, '#000000'][k % 4]);
        if (a.you && st.youGlow) { const ay = b.oy - 4 + Math.round(Math.sin(t * 5)); R(x - 1, ay, 3, 1, '#f2c25a'); P(x, ay + 1, '#f2c25a'); }
        break;
      }
      case 'robot': {
        const map = VAR[a.v] || VAR.robot;
        if (a.pose === 'lie') { R(x - 5, y - 3, 10, 3, map.m); R(x - 5, y - 1, 10, 1, map.d); P(x - 4, y - 2, map.e); break; }
        if (map.e !== '#202428') glowD(x, y - 9, 3, map.e, 0.25);
        const b = spr(ROBOT, x, y, map, a.s || 1, al, a.flip);
        if (a.noise) for (let k = 0; k < 24; k++) P(b.ox + Math.random() * 5, b.oy + Math.random() * 10, ['#ffffff', '#7fe8ff', '#ff3b3b'][k % 3]);
        break;
      }
      case 'wisp': {
        const by = y - 6 + Math.sin(t * 3) * 1.5; glowD(x, by, 5, '#9ad8ff', 0.45 * al); disc(x, by, 1.2, '#ffffff', al);
        if (a.mv) for (let k = 0; k < 3; k++) P(x - (a.flip ? -1 : 1) * (3 + k * 2) + Math.random(), by + (Math.random() - 0.5) * 2, '#9ad8ff');
        break;
      }
      case 'tiger': {
        const d = a.flip ? -1 : 1, c = '#b07a3a', st2 = '#3a2010', lg = Math.floor(t * 10) % 2;
        R(x - 4, y - 5, 9, 3, c); R(x + d * 5 - (d < 0 ? 2 : 0), y - 7, 3, 3, c); P(x + d * 6, y - 6, '#ffe08a');
        for (let i = -3; i <= 3; i += 2) P(x + i, y - 5, st2);
        R(x - 3, y - 2, 1, 2 + (a.mv ? lg : 0), c); R(x - 1, y - 2, 1, 2, c); R(x + 2, y - 2, 1, 2 + (a.mv ? 1 - lg : 0), c); R(x + 4, y - 2, 1, 2, c);
        line(x - d * 4, y - 5, x - d * 7, y - 7, c);
        break;
      }
      case 'orni': {
        const d = a.flip ? -1 : 1, f = Math.floor(t * 14) % 2;
        R(x - 5, y - 1, 10, 3, '#5a5e66'); R(x - 5, y + 1, 10, 1, '#3a3e44'); P(x + 4 * d, y - 1, '#9ad8ff'); P(x + 3 * d, y - 1, '#9ad8ff'); R(x - 9 * d - (d > 0 ? 0 : 3), y, 4, 1, '#4a4e56');
        if (f) { line(x - 1, y - 1, x - 8, y - 5, '#a8acb4'); line(x + 1, y - 1, x + 8, y - 5, '#a8acb4'); }
        else { line(x - 1, y - 1, x - 9, y, '#a8acb4'); line(x + 1, y - 1, x + 9, y, '#a8acb4'); }
        break;
      }
      case 'ship': {
        const m = Object.assign({}, VAR[a.v === 'imperial' ? 'imperialS' : a.v === 'matre' ? 'matreS' : a.v] || VAR.human);
        if (Math.floor(t * 12) % 2) m.e = '#ffffff';
        if (a.warp) { const L = a.warp * 70; for (let k = 0; k < 4; k++) line(x - (a.flip ? -1 : 1) * 4, y + k - 1, x - (a.flip ? -1 : 1) * (4 + L * (0.6 + k * 0.15)), y + k - 1, k % 2 ? m.w : '#ffffff', 0.7); }
        if (a.trail && a.hist) a.hist.forEach((hp, i) => P(hp[0], hp[1], i % 2 ? m.e : '#ffffff'));
        spr(SHIP, x, y + 2 * (a.s || 1), m, a.s || 1, al, a.flip);
        if (a.you && st.youGlow) { const ay = y - 5 * (a.s || 1) + Math.round(Math.sin(t * 5)); R(x - 1, ay, 3, 1, '#f2c25a'); P(x, ay + 1, '#f2c25a'); }
        break;
      }
      case 'big': {
        const L = a.len || 60, c = a.v === 'imperial' ? ['#b08a3a', '#d8b25a', '#6a4a1a'] : ['#6a5e50', '#8a7c6a', '#3e352c'];
        if (al < 0.05) break;
        R(x - L / 2, y - 4, L, 8, c[0]); R(x - L / 2 + 2, y - 5, L - 4, 1, c[1]); R(x - L / 2, y + 3, L, 1, c[2]); R(x - L / 2 - 2, y - 3, 2, 6, c[2]); R(x + L / 2, y - 3, 2, 6, c[2]);
        for (let i = 4; i < L - 4; i += 6) P(x - L / 2 + i, y - 1, Math.sin(t * 2 + i) > -0.3 ? '#ffcf7a' : '#5a4a3a');
        break;
      }
      case 'pod': R(x - 2, y - 2, 5, 3, '#6a6e78'); P(x, y - 2, '#9aa4ae'); P(x + 2, y - 1, '#ffe08a'); break;
      case 'tank': {
        const w = 12, h = 22, x0 = Math.round(x - w / 2), y0 = Math.round(y - h);
        R(x0 - 1, y0 - 2, w + 2, 2, '#4a525a'); R(x0 - 1, y, w + 2, 2, '#4a525a');
        R(x0, y0, w, h, '#0c161c'); const fh = Math.round(h * clamp(a.fill || 0, 0, 1));
        if (fh > 0) { D(x0, y0 + h - fh, w, fh, a.c || '#e07a2f', 0.75); for (let k = 0; k < 3; k++) P(x0 + 2 + ((t * 7 + k * 4) | 0) % (w - 3), y0 + h - ((t * 14 + k * 7) % fh), '#ffe8c0'); }
        if (a.occ) spr(KID.stand, x, y - 6, { h: '#140c08', f: '#1a1008', r: '#140c08', a: '#140c08' }, 1, 0.85);
        R(x0 + 1, y0 + 1, 1, h - 2, '#3a5a6a');
        break;
      }
      case 'term': { R(x - 4, y - 8, 8, 6, '#141c24'); R(x - 3, y - 7, 6, 4, a.on === 0 ? '#06080a' : '#1a9aad'); if (a.on !== 0) for (let k = 0; k < 3; k++) R(x - 2, y - 7 + k, 1 + ((t * 5 + k * 3) | 0) % 4, 1, '#bff6ff'); R(x - 1, y - 2, 2, 2, '#2a323a'); break; }
      case 'box': { const s = a.s || 1; R(x - 4 * s, y - 5 * s, 8 * s, 5 * s, '#0a0806'); R(x - 4 * s, y - 5 * s, 8 * s, s, '#3a2e22'); R(x - 4 * s, y - 5 * s, s, 5 * s, '#2a2018'); break; }
      case 'cube': { glowD(x, y - 1, 6, '#7fe8ff', 0.35 * al + 0.1 * Math.sin(t * 5)); R(x - 1, y - 2, 3, 3, '#bff6ff'); P(x, y - 1, '#ffffff'); break; }
      case 'pill': { glowD(x, y, 4, a.c || '#ff9a3a', 0.4 * al); P(x, y, a.c || '#ffb066'); break; }
      case 'knife': { line(x - 2, y, x + 2, y, '#e8e8f0'); P(x + 2, y, '#ffffff'); break; }
      case 'cart': {
        R(x - 11, y - 10, 22, 7, '#3a2a1a'); R(x - 11, y - 10, 22, 1, '#f2c25a'); R(x - 9, y - 14, 18, 4, '#8a2a24'); R(x - 9, y - 14, 18, 1, '#f2c25a');
        disc(x - 7, y - 2, 2, '#1a120a'); disc(x + 7, y - 2, 2, '#1a120a'); P(x - 7, y - 2, '#f2c25a'); P(x + 7, y - 2, '#f2c25a');
        break;
      }
      case 'eye': { const rr = a.r || 10; if (rr < 0.5) break; glowD(x, y, rr * 1.8, '#ff3b3b', 0.35 + 0.1 * Math.sin(t * 4)); disc(x, y, rr, '#4a0808'); disc(x, y, rr * 0.7, '#a81818'); disc(x, y, rr * 0.35, '#ff5a3a'); P(x - rr * 0.3, y - rr * 0.3, '#ffd0c0'); break; }
      case 'crystal': { glowD(x, y, 9, '#9ad8ff', 0.35 + 0.1 * Math.sin(t * 3)); for (let dy = -4; dy <= 4; dy++) { const ww = 4 - Math.abs(dy); R(x - ww, y + dy, 2 * ww + 1, 1, dy < 0 ? '#bfe8ff' : '#6aa0c8'); } break; }
      case 'scroll': { R(x - 7, y - 3, 14, 4, '#e8d8b0'); R(x - 8, y - 3, 1, 4, '#b8a070'); R(x + 7, y - 3, 1, 4, '#b8a070'); const n = Math.floor((a.p || 0) * 24); for (let i = 0; i < n; i++) P(x - 6 + (i % 12), y - 2 + Math.floor(i / 12) * 2, i === n - 1 ? '#f2c25a' : '#6a4a2a'); break; }
      case 'thumper': {
        R(x, y - 8, 1, 8, '#8a7a6a'); R(x - 1, y - 9, 3, 2, '#5a4a3a');
        if (a.on !== 0) { const ph = (t * 1.3) % 1; ringD(x, y - 1, ph * 16, '#f5d79a', 1 - ph, 0.4); if (ph < 0.1) R(x - 1, y - 10, 3, 1, '#ffe08a'); }
        break;
      }
      case 'bridge': {
        const x0 = 24, x1 = 168, dk = y, b = a.b || 0, c = '#7a7a6a', cd = '#4a4a40';
        const seg = (s0, s1, dy) => { for (let xx = s0; xx < s1; xx++) { const yy = dk + dy + (dy ? (xx - (s0 + s1) / 2) * 0.15 * b : 0); if (yy > 64) continue; R(xx, yy, 1, 3, c); P(xx, yy, '#a8a890'); } };
        seg(x0, 82, 0); seg(110, x1, 0); seg(82, 110, b * 34);
        [36, 66, 126, 156].forEach(px => { R(px - 2, dk + 3, 4, 64 - dk - 3, cd); });
        [[36, 66], [126, 156]].forEach(([p0, p1]) => { const mx = (p0 + p1) / 2, rr = (p1 - p0) / 2 - 2; for (let i = 0; i <= 20; i++) { const an = Math.PI + i / 20 * Math.PI; P(mx + Math.cos(an) * rr, dk + 3 - Math.sin(an) * rr * 0.5 + rr * 0.5, cd); } });
        if (b < 0.5) R(82, dk + 3, 28, 1, cd);
        break;
      }
      case 'door': { const o = clamp(a.open || 0, 0, 1); R(x - 7, y - 26, 14, 26, '#1a1410'); R(x - 6, y - 25, 12, 25, '#0a0806'); if (o > 0) { R(x - 6, y - 25, Math.round(12 * o), 25, '#ffe8b0'); D(x - 6 - 10 * o, y - 25, 10 * o, 25, '#ffe8b0', 0.15); } break; }
      case 'banner': { if (al < 0.05) break; R(x - 6, y - 24, 12, 24, '#8a2420'); R(x - 6, y - 24, 12, 1, '#f2c25a'); R(x - 1, y - 18, 2, 10, '#f2c25a'); for (let i = 0; i < 12; i += 2) P(x - 6 + i, y, '#8a2420'); break; }
      case 'tent': { R(x - 14, y - 10, 28, 10, '#8a8a92'); R(x - 16, y - 12, 32, 2, '#b0b0b8'); R(x - 2, y - 7, 4, 7, '#1a1a1e'); P(x - 10, y - 6, '#ffe08a'); P(x + 10, y - 6, '#ffe08a'); break; }
      case 'worm': drawWorm(st, a); break;
    }
  }

  /* ---------- 特效 ---------- */
  const FXF = {
    flash: (st, [c, dur]) => ({ dur: dur || 0.3, layer: 2, draw(p) { D(0, 0, W, H, c, 1 - p); } }),
    tint(st, [c, a, dur]) { let T = st.tints.find(x => x.c === c); if (!T) { T = { c, a: 0 }; st.tints.push(T); } const from = T.a; return { dur: dur || 0.01, update(p) { T.a = lerp(from, a, EASE.inOut(p)); } }; },
    shake: (st, [amp, dur]) => ({ dur: dur || 0.4, update(p) { st.shakeAmp = Math.max(st.shakeAmp, amp * (1 - p)); } }),
    burst(st, [x, y, o]) {
      o = o || {}; const n = o.n || 16, cs = o.c || ['#ffffff'], sp = o.sp || 1, life = o.life || 0.9, gr = o.g == null ? 0.04 : o.g, ps = [];
      for (let i = 0; i < n; i++) { const an = o.up ? -Math.PI / 2 + (Math.random() - 0.5) * 1.8 : Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.9); ps.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l: life * (0.5 + Math.random() * 0.5), c: cs[i % cs.length] }); }
      return { dur: life, layer: o.top ? 2 : 1, step(dt) { for (const p of ps) { p.x += p.vx * dt * 24; p.y += p.vy * dt * 24; p.vy += gr * dt * 24; p.l -= dt; } }, draw() { for (const p of ps) if (p.l > 0) P(p.x, p.y, p.c); } };
    },
    ring: (st, [x, y, o]) => { o = o || {}; const R0 = o.r || 20, n = o.n || 1, c = o.c || '#ffffff', d = o.dur || 1; return { dur: d + (n - 1) * 0.3, layer: 1, draw(p, t) { for (let k = 0; k < n; k++) { const tt = (t - k * 0.3) / d; if (tt < 0 || tt > 1) continue; ringD(x, y, R0 * EASE.out(tt), c, 1 - tt, o.sy); } } }; },
    glow: (st, [x, y, o]) => { o = o || {}; const d = o.dur || 0; return { dur: d || Infinity, layer: o.back ? 0 : 1, draw(p, t) { let k = o.a == null ? 0.5 : o.a; if (d) k *= p < 0.2 ? p / 0.2 : p > 0.7 ? (1 - p) / 0.3 : 1; else k *= Math.min(1, t / 0.4); if (o.pulse) k *= 0.75 + 0.25 * Math.sin(t * 4 * o.pulse); glowD(x, y, o.r || 8, o.c || '#ffffff', k); } }; },
    aura(st, [id, o]) {
      o = o || {}; const ps = [];
      return { dur: o.dur || 1.5, layer: 1, step(dt, p) { const a = st.get(id); if (a && p < 0.85 && Math.random() < 0.7) ps.push({ x: a.x + (Math.random() - 0.5) * 8, y: a.y - Math.random() * 10, l: 1 }); for (const q of ps) { q.y -= 0.4; q.l -= dt * 1.2; } }, draw() { for (const q of ps) if (q.l > 0) P(q.x, q.y, q.l > 0.5 ? o.c || '#ffe08a' : '#ffffff'); } };
    },
    dome: (st, [x, y, r, c]) => ({ dur: Infinity, layer: 1, draw(p, t) { const k = Math.min(1, t / 0.7), rr = r * EASE.out(k); for (let dy = -Math.round(rr); dy <= 0; dy++) { const w = Math.round(Math.sqrt(Math.max(0, rr * rr - dy * dy))); D(x - w, y + dy, 2 * w + 1, 1, c, 0.13); } const n = Math.round(rr * 3.2); for (let i = 0; i <= n; i++) { const an = Math.PI + i / n * Math.PI, px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr; if (Math.random() < 0.85) P(px, py, Math.random() < 0.2 ? '#ffffff' : c); } } }),
    gas: (st, [x, y, c, dur]) => ({ dur: dur || 1.2, layer: 1, draw(p) { const rr = 4 + p * 26; for (let k = 0; k < 6; k++) disc(x + Math.sin(k * 2.1 + p * 3) * rr * 0.45, y - Math.cos(k * 1.7) * rr * 0.3, rr * 0.5, c, (1 - p) * 0.55); } }),
    beam: (st, [x0, y0, x1, y1, c, dur, x2, y2]) => ({ dur: dur || 0.3, layer: 1, draw(p) { const ex = x2 == null ? x1 : lerp(x1, x2, p), ey = y2 == null ? y1 : lerp(y1, y2, p); if (Math.random() < 0.85) { line(x0, y0, ex, ey, c); line(x0, y0 + 1, ex, ey + 1, '#ffffff', 0.4); } glowD(ex, ey, 4, c, 0.5); } }),
    fire: (st, [x0, x1, y]) => ({ dur: Infinity, layer: 1, draw(p, t) { const xe = x0 + (x1 - x0) * Math.min(1, t / 1.3); for (let x = x0; x <= xe; x++) { const h = 1 + Math.floor((Math.sin(x * 1.7 + t * 14) + 1) * 1.6 + Math.random() * 2); for (let k = 0; k < h; k++) P(x, y - k, k === 0 ? FIRE[0] : k < 3 ? FIRE[1] : FIRE[2]); if (Math.random() < 0.03) st.smoke.push({ x, y: y - h, l: 1 }); } } }),
    sprout(st, [x0, x1, y, dur]) {
      const pl = []; for (let x = x0; x < x1; x += 3 + Math.floor(Math.random() * 4)) pl.push({ x, y: y + Math.floor(Math.random() * 6) - 2, t0: (x - x0) / Math.max(1, x1 - x0) * (dur || 2) * 0.8 + Math.random() * 0.3, f: Math.random() < 0.2 });
      return { dur: Infinity, layer: 1, draw(p, t) { for (const q of pl) { const k = clamp((t - q.t0) / 0.6, 0, 1); if (k <= 0) continue; const h = Math.round(k * 3); R(q.x, q.y - h, 1, h + 1, '#4a8a3a'); if (k > 0.6) { P(q.x - 1, q.y - h + 1, '#8ac04a'); P(q.x + 1, q.y - h, '#8ac04a'); } if (k >= 1 && q.f) P(q.x, q.y - h - 1, '#f2c25a'); } } };
    },
    ghosts(st, [o]) {
      o = o || {}; const n = o.n || 14, gs = [];
      for (let i = 0; i < n; i++) gs.push({ x: 10 + Math.random() * 172, y: 38 + Math.floor(Math.random() * 3) * 8, t0: Math.random() * 0.9 });
      return { dur: o.dur || 3.4, layer: 0, draw(p, t) { for (const q of gs) { const k = clamp((t - q.t0) / 0.6, 0, 1) * (p > 0.75 ? (1 - p) / 0.25 : 1); if (k > 0) spr(KID.stand, q.x, q.y, VAR.ghost, 1, k * 0.55, false, o.c || '#9ab8ff'); } } };
    },
    threads(st, [x, y, c, dur, top]) {
      const rs = []; for (let i = 0; i < 16; i++) rs.push({ an: i / 16 * 6.283 + Math.random() * 0.3, l: 40 + Math.random() * 80, br: Math.random() * 0.8 + 0.2 });
      return { dur: dur || 2, layer: top ? 2 : 1, draw(p) { const k = EASE.out(Math.min(1, p * 1.6)), fa = p > 0.7 ? (1 - p) / 0.3 : 1; for (const q of rs) { const ex = x + Math.cos(q.an) * q.l * k, ey = y + Math.sin(q.an) * q.l * k * 0.6; line(x, y, ex, ey, c, 0.7 * fa); const bx = x + Math.cos(q.an) * q.l * k * q.br, by = y + Math.sin(q.an) * q.l * k * q.br * 0.6; line(bx, by, bx + Math.cos(q.an + 0.6) * 10 * k, by + Math.sin(q.an + 0.6) * 6 * k, c, 0.5 * fa); } } };
    },
    path: (st, [x0, y0, x1, y1]) => ({ dur: Infinity, layer: 1, draw(p, t) { const n = 30, k = Math.min(1, t / 1.2); for (let i = 0; i < n * k; i++) { const u = i / n, x = lerp(x0, x1, u), yy = lerp(y0, y1, u) + Math.sin(u * 7) * 2; P(x, yy, Math.sin(t * 6 - i * 0.5) > 0.3 ? '#fff0a0' : '#f2c25a'); } } }),
    star: (st, [x, y]) => ({ dur: Infinity, layer: 1, draw(p, t) { const k = Math.min(1, t / 0.8), a = Math.round(1 + k * 2 + (Math.sin(t * 5) > 0.5 ? 1 : 0)); glowD(x, y, 5, '#fff0c0', 0.35 * k); P(x, y, '#ffffff'); for (let i = 1; i <= a; i++) { P(x + i, y, '#fff0c0'); P(x - i, y, '#fff0c0'); P(x, y + i, '#fff0c0'); P(x, y - i, '#fff0c0'); } } }),
    warp: (st, [id, dur]) => { const a = st.get(id); const d = dur || 1; return { dur: d, update(p) { if (!a) return; a.warp = p; a.a = 1 - EASE.in(p); if (p >= 1) { a.a = 0; a.warp = 0; } } }; },
    morph: (st, [id, v, dur]) => { const a = st.get(id); let done = false; return { dur: dur || 0.6, update(p) { if (!a) return; a.noise = p < 1; if (p >= 0.5 && !done) { a.v = v; done = true; } if (p >= 1) a.noise = false; } }; },
    swap: (st, [id, type, props, dur]) => { const a = st.get(id); let done = false; return { dur: dur || 0.7, update(p) { if (!a) return; a.noise = p < 1; if (p >= 0.5 && !done) { a.type = type; Object.assign(a, props || {}); done = true; } if (p >= 1) a.noise = false; } }; },
    portal: (st, [x, y, dur]) => ({ dur: dur || 1.5, layer: 1, draw(p, t) { for (let arm = 0; arm < 4; arm++) for (let k = 0; k < 24; k++) { const r0 = (1 - p) * 26 * (k / 24), an = k * 0.35 + t * 7 + arm * 1.571; P(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * 0.8, k % 3 ? '#c8a0ff' : '#ffffff'); } } }),
    trout(st, [x, y, dur]) { const ps = []; for (let i = 0; i < 40; i++) { const an = Math.random() * 6.283, r0 = 18 + Math.random() * 18; ps.push({ sx: x + Math.cos(an) * r0, sy: y - 4 + Math.sin(an) * r0 * 0.35, tx: x + (Math.random() - 0.5) * 4, ty: y - Math.random() * 9 }); } return { dur: dur || 1.4, layer: 1, draw(p, t) { const k = EASE.inOut(p); for (const q of ps) P(lerp(q.sx, q.tx, k) + Math.sin(t * 20 + q.sx) * 0.7, lerp(q.sy, q.ty, k), Math.random() < 0.5 ? '#2a1a14' : '#5a3a2e'); } }; },
    scatter(st, [x, y, dur]) { const ps = []; for (let i = 0; i < 40; i++) ps.push({ vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.3) * 0.5 }); return { dur: dur || 1.6, layer: 1, draw(p, t) { for (const q of ps) { const xx = x + q.vx * t * 24, yy = clamp(y + q.vy * t * 24, 65, 79); if (Math.random() < 1 - p * 0.7) P(xx + Math.sin(t * 18 + q.vx * 9) * 0.6, yy, Math.random() < 0.5 ? '#2a1a14' : '#5a3a2e'); } } }; },
    dying: (st, [n, dur]) => { const s = []; for (let i = 0; i < (n || 40); i++) s.push({ x: Math.random() * W, y: Math.random() * 60, d: Math.random() * (dur || 2) }); return { dur: (dur || 2) + 0.3, layer: 2, draw(p, t) { for (const q of s) { if (t < q.d) P(q.x, q.y, '#ffffff'); else if (t < q.d + 0.12) { P(q.x, q.y, '#ff8a5a'); P(q.x + 1, q.y, '#ff8a5a'); P(q.x - 1, q.y, '#ff8a5a'); } } } }; },
    net: (st) => ({ dur: Infinity, layer: 2, draw(p, t) { const a = Math.min(0.28, t / 4); for (let x = 6; x < W; x += 14) line(x, 0, x, H, '#7fe8ff', a * (0.6 + 0.4 * Math.sin(t * 2 + x))); for (let y = 6; y < H; y += 14) line(0, y, W, y, '#7fe8ff', a); } }),
    glitch: (st, [dur]) => ({ dur: dur || 1, update(p) { st.glitch = p < 1 ? 1 - p * 0.6 : 0; } }),
    rays: (st, [x, o]) => { o = o || {}; const w = o.w || 12; return { dur: o.dur || Infinity, layer: 0, draw(p, t) { const k = Math.min(1, t / 0.6); D(x - w / 2, 0, w, H, o.c || '#ffe8a0', 0.12 * k); D(x - w / 4, 0, w / 2, H, o.c || '#ffe8a0', 0.18 * k); if (Math.random() < 0.5) P(x - w / 2 + Math.random() * w, Math.random() * 70, '#fff0c0'); } }; },
    fleet: (st, [n]) => { const s = []; for (let i = 0; i < (n || 24); i++) s.push({ x: Math.random() * W, y: 4 + Math.random() * 30, d: Math.random() * 1.2 }); return { dur: Infinity, layer: 2, draw(p, t) { for (const q of s) if (t > q.d) { P(q.x - t * 0.6, q.y, '#ff3b3b'); } } }; },
    lights: (st, [grp, on, dur]) => { const L = st.lights[grp] || [], tv = on === true ? 1 : on === false ? 0 : on, from = L.map(l => l.on); return { dur: dur || 0.01, update(p) { L.forEach((l, i) => { const k = clamp(p * L.length - i, 0, 1); l.on = lerp(from[i], tv, k); }); } }; },
    lightc: (st, [grp, c, dur]) => { const L = st.lights[grp] || []; return { dur: dur || 0.01, update(p) { L.forEach((l, i) => { if (p * L.length >= i) { l.c = c; l.pulse = 0; } }); } }; }
  };

  /* ---------- 時間軸步驟 ---------- */
  const STEP = {
    move(st, [id, x, y, dur, ease]) { const a = st.get(id); if (!a) return; st.tween(a, { x, y }, dur || 1, ease || 'inOut', true); },
    tween(st, [id, props, dur, ease]) { const a = st.get(id); if (!a) return; st.tween(a, props, dur || 1, ease || 'inOut', false); },
    worm(st, [id, props, dur, ease]) { STEP.tween(st, [id, props, dur, ease || 'lin']); },
    fade(st, [id, to, dur]) { const a = st.get(id); if (a) st.tween(a, { a: to }, dur || 0.5, 'lin'); },
    hide(st, [id, dur]) { STEP.fade(st, [id, 0, dur || 0.3]); },
    show(st, [id, dur]) { STEP.fade(st, [id, 1, dur || 0.3]); },
    pose(st, [id, pose]) { const a = st.get(id); if (a) a.pose = pose; },
    set(st, [id, props]) { if (id === '_st') { Object.assign(st, props); return; } const a = st.get(id); if (a) Object.assign(a, props); },
    kill(st, [id]) { st.actors = st.actors.filter(a => a.id !== id); },
    trail(st, [id]) { const a = st.get(id); if (a) { a.trail = 1; a.hist = []; } },
    spawn(st, [id, type, x, y, props]) { st.add([id, type, x, y, props]); },
    crowd(st, [x0, x1, y, n, o]) { o = o || {}; for (let i = 0; i < n; i++) { const a = st.add(['cr' + (st.crN++), Math.random() < 0.35 ? 'kid' : 'fig', Math.round(x0 + (x1 - x0) * (i + 0.5) / n + (Math.random() - 0.5) * 3), y + Math.floor(Math.random() * 2), { v: o.v || 'worker', torch: o.torch && Math.random() < 0.7, a: 0 }]); st.tween(a, { a: 1 }, 0.6 + Math.random() * 0.6, 'lin'); } },
    poseall(st, [pre, pose]) { st.actors.forEach(a => { if (a.id.indexOf(pre) === 0) a.pose = pose; }); },
    breach(st, [dur]) { st.tween(st, { breach: 1 }, dur || 0.8, 'out'); }
  };

  /* ---------- 舞台 ---------- */
  function Stage(cv, spec, key, opts) {
    this.cv = cv; this.cx = cv.getContext('2d'); cv.width = W; cv.height = H;
    this.buf = mk(W, H); this.bx = this.buf.getContext('2d');
    this.bgc = mk(W, H); this.fgc = mk(W, H);
    this.spec = spec || {}; this.key = key || 'x'; this.opts = opts || {};
    this.visible = true; this.load();
  }
  Stage.prototype = {
    load() {
      const spec = this.spec;
      Object.assign(this, { t: 0, actors: [], fx: [], q: [], tweens: [], tints: [], lights: {}, tw: [], smoke: [], shakeAmp: 0, glitch: 0, beatAt: null, crN: 0, breach: 0, calm: false, near: null, inputDir: 0, target: null, you: null, marks: [] });
      const r = rng(hash(this.key)), S = SETS[spec.s] || SETS.desert, o = spec.o || {};
      this.S = S; this.o = o;
      g = this.bgc.getContext('2d'); g.clearRect(0, 0, W, H); S.build(this, o, r);
      g = this.fgc.getContext('2d'); g.clearRect(0, 0, W, H); if (S.front) S.front(this, o, r);
      if (spec.lights) for (const k in spec.lights) this.addLights(k, spec.lights[k], '#ffcf7a', 1);
      (spec.a || []).forEach(a => this.add(a));
      if (S.init) S.init(this, o);
      this.sched(spec.intro || [], 0);
      this.loopAt = spec.loop ? 0 : Infinity;
      if (this.opts.play) this.setupPlay();
    },
    addLights(grp, arr, c, on) { const L = this.lights[grp] || (this.lights[grp] = []); arr.forEach(p => L.push({ x: p[0], y: p[1], c: p[2] || c, on: p[3] == null ? (on == null ? 1 : on) : p[3] })); },
    add(d) { const a = Object.assign({ id: d[0], type: d[1], x: d[2], y: d[3], a: 1, pose: 'stand', s: 1, ph: Math.random() * 6 }, d[4] || {}); a.hx = a.x; a.hy = a.y; this.actors.push(a); return a; },
    get(id) { for (const a of this.actors) if (a.id === id) return a; return null; },
    addFx(f) { if (f) { f.t = 0; this.fx.push(f); } return f; },
    sched(steps, off) { const now = this.t; steps.forEach(s => this.q.push({ at: now + off + s[0], s })); this.q.sort((a, b) => a.at - b.at); },
    tween(o, props, dur, ease, walk) {
      const k = {}; for (const p in props) if (props[p] != null) k[p] = [o[p] == null ? 0 : o[p], props[p]];
      this.tweens = this.tweens.filter(tw => !(tw.o === o && Object.keys(k).some(p => p in tw.k)));
      this.tweens.push({ o, k, t0: this.t, dur: Math.max(0.01, dur), ease: EASE[ease] || EASE.inOut, walk });
      if (walk && 'x' in k && k.x[1] !== k.x[0]) o.flip = o.type === 'ship' || o.type === 'orni' || o.type === 'tiger' || o.type === 'fig' || o.type === 'kid' || o.type === 'wisp' ? k.x[1] < k.x[0] : o.flip;
    },
    run(s) { const name = s[1], args = s.slice(2); if (!this.ff && window.PixelStage.onStep) window.PixelStage.onStep(name, args); if (STEP[name]) STEP[name](this, args); else if (FXF[name]) this.addFx(FXF[name](this, args)); },
    setupPlay() {
      const spec = this.spec, n = this.opts.choices || 2;
      let you = spec.you ? this.get(spec.you) : null;
      if (!you) you = this.add(['_wisp', 'wisp', 96, spec.youY || this.ground || 66, {}]);
      you.you = true; this.you = you; this.youGlow = true;
      const xs = spec.marks || (n === 2 ? [22, 170] : n === 3 ? [22, 96, 170] : [18, 66, 126, 174]);
      const y = Math.max(30, spec.markY || you.y);
      this.marks = xs.slice(0, n).map((x, i) => ({ x, y, i }));
    },
    input(dir) { this.inputDir = dir; if (dir) this.target = null; },
    walkTo(x) { const bd = this.spec.bounds || [6, W - 6]; this.target = clamp(x, bd[0], bd[1]); },
    pickAt(x) { let best = null, bd = 12; this.marks.forEach(m => { const d = Math.abs(m.x - x); if (d < bd) { bd = d; best = m; } }); return best; },
    interact() { if (this.near != null && this.opts.onPick) this.opts.onPick(this.near); },
    beat(kind) {
      if (this.beatAt != null) return;
      this.marks = []; this.youGlow = false; this.inputDir = 0; this.target = null; this.near = null;
      if (this.opts.onNear) this.opts.onNear(null);
      let off = 0;
      if (this.you) { const y = this.you; if (Math.abs(y.x - y.hx) > 1) { this.tween(y, { x: y.hx, y: y.hy }, 0.35, 'inOut', true); off = 0.4; } if (y.type === 'wisp') this.tween(y, { a: 0 }, 0.4, 'lin'); }
      if (kind === 'vision') { this.addFx(FXF.glitch(this, [1.1])); this.addFx(FXF.tint(this, ['#2a5aff', 0.2, 0.3])); this.sched([[1.0, 'tint', '#2a5aff', 0, 0.4]], off); off += 1.1; }
      this.beatAt = this.t + off; this.beatKind = kind;
      const steps = this.spec.beat || [];
      this.sched(steps, off);
      const DI = { move: 5, tween: 4, worm: 4, fade: 4, flash: 3, shake: 3, tint: 4, gas: 5, beam: 7, lights: 4, threads: 5 };
      let end = 0; steps.forEach(s => { const i = DI[s[1]], d = i != null && typeof s[i] === 'number' ? s[i] : 1.2; end = Math.max(end, s[0] + d); });
      this.beatEnd = this.beatAt + end + 0.6;
    },
    replay() { const had = this.beatAt != null; this.opts = Object.assign({}, this.opts, { play: false }); this.load(); if (had) this.beat('canon'); },
    update(dt) {
      this.t += dt; const t = this.t;
      while (this.q.length && this.q[0].at <= t) this.run(this.q.shift().s);
      if (this.spec.loop && t >= this.loopAt) { this.sched(this.spec.loop.steps, 0); this.loopAt = t + this.spec.loop.every; }
      for (const a of this.actors) if (a.mv && !this.tweens.some(tw => tw.o === a && tw.walk)) a.mv = false;
      this.tweens = this.tweens.filter(tw => {
        const p = clamp((t - tw.t0) / tw.dur, 0, 1), e = tw.ease(p);
        for (const k in tw.k) tw.o[k] = lerp(tw.k[k][0], tw.k[k][1], e);
        if (tw.walk) tw.o.mv = p < 1;
        return p < 1;
      });
      this.shakeAmp = 0; this.glitch = 0;
      this.fx = this.fx.filter(f => { f.t += dt; const p = f.dur === Infinity ? 0 : clamp(f.t / f.dur, 0, 1); if (f.step) f.step(dt, p); if (f.update) f.update(p); return f.dur === Infinity || f.t < f.dur; });
      for (const a of this.actors) if (a.trail) { a.hist = a.hist || []; a.hist.push([a.x, a.y]); if (a.hist.length > 6) a.hist.shift(); }
      this.smoke = this.smoke.filter(s => { s.y -= 0.35; s.x += 0.1; s.l -= dt * 0.6; return s.l > 0; });
      // 操作人物
      const y = this.you;
      if (y && this.beatAt == null) {
        let dir = this.inputDir;
        if (!dir && this.target != null) { const d = this.target - y.x; if (Math.abs(d) < 1) { this.target = null; } else dir = Math.sign(d); }
        const bd = this.spec.bounds || [6, W - 6];
        if (dir) { const sp = y.type === 'ship' ? 46 : y.type === 'wisp' ? 50 : 30; y.x = clamp(y.x + dir * sp * dt, bd[0], bd[1]); y.mv = true; y.flip = dir < 0; } else if (!this.tweens.some(tw => tw.o === y)) y.mv = false;
        let near = null; this.marks.forEach(m => { if (Math.abs(m.x - y.x) < 7) near = m.i; });
        if (near !== this.near) { this.near = near; if (this.opts.onNear) this.opts.onNear(near); }
      }
    },
    render() {
      g = this.bx; const t = this.t;
      g.drawImage(this.bgc, 0, 0);
      if (this.S.amb) this.S.amb(this, this.o);
      for (const grp in this.lights) for (const l of this.lights[grp]) {
        let on = l.on; if (on <= 0.02) continue;
        if (l.pulse) on *= 0.55 + 0.45 * Math.sin(t * 3 + l.x);
        if (l.flick) on *= 0.75 + Math.random() * 0.25;
        if (l.blink && Math.floor(t * 2 + l.x) % 2) on *= 0.15;
        const ly = l.bob ? l.y + Math.sin(t * 1.5 + l.x) * 1.2 : l.y;
        if (l.big) { glowD(l.x, ly, 6, l.c, 0.5 * on); disc(l.x, ly, 1.5, '#ffffff', on); } else { glowD(l.x, ly, 2.5, l.c, 0.35 * on); D(l.x, ly, 1, 1, l.c, on); }
      }
      for (const f of this.fx) if (f.layer === 0 && f.draw) f.draw(f.dur === Infinity ? 0 : clamp(f.t / f.dur, 0, 1), f.t);
      const list = this.actors.slice().sort((a, b) => (a.z || (a.type === 'worm' ? -1 : a.y)) - (b.z || (b.type === 'worm' ? -1 : b.y)));
      for (const a of list) if (!a.xray) drawActor(this, a);
      for (const s of this.smoke) D(s.x, s.y, 2, 2, '#5a5a5a', s.l * 0.5);
      for (const f of this.fx) if (f.layer === 1 && f.draw) f.draw(f.dur === Infinity ? 0 : clamp(f.t / f.dur, 0, 1), f.t);
      g.drawImage(this.fgc, 0, 0);
      if (this.S.over) this.S.over(this, this.o);
      // 選項光柱
      for (const m of this.marks) {
        const hot = this.near === m.i, k = 0.6 + 0.4 * Math.sin(t * 4 + m.i), top = m.y - 22;
        D(m.x - 3, top, 7, 22, '#f2c25a', (hot ? 0.3 : 0.14) * k); R(m.x, top + 2, 1, 20, hot ? '#fff0a0' : '#f2c25a');
        ringD(m.x, m.y, hot ? 6 : 5, '#f2c25a', 0.8, 0.3);
        for (let i = 0; i < 2; i++) P(m.x - 2 + Math.random() * 5, m.y - ((t * 12 + i * 9 + m.x) % 20), '#fff0a0');
        R(m.x - 3, top - 8, 7, 7, hot ? '#f2c25a' : '#1a120a'); digit(m.i + 1, m.x - 1, top - 7, hot ? '#1a120a' : '#f2c25a');
      }
      for (const T of this.tints) if (T.a > 0.01) D(0, 0, W, H, T.c, T.a);
      for (const a of list) if (a.xray) spr(a.type === 'kid' ? KID.stand : FIG.stand, a.x, a.y, null, a.s || 1, 1, false, a.xray);
      for (const f of this.fx) if (f.layer === 2 && f.draw) f.draw(f.dur === Infinity ? 0 : clamp(f.t / f.dur, 0, 1), f.t);
      if (t < 0.7) DD(0, 0, W, H, '#000000', 1 - t / 0.7);
      if (this.glitch > 0) {
        for (let i = 0; i < 7; i++) { const y = Math.floor(Math.random() * H), h = 1 + Math.floor(Math.random() * 6), dx = Math.round((Math.random() - 0.5) * 14 * this.glitch); g.drawImage(this.buf, 0, y, W, h, dx, y, W, h); }
        D(0, 0, W, H, '#1a3aa0', 0.22 * this.glitch);
        for (let i = 0; i < 40; i++) P(Math.random() * W, Math.random() * H, Math.random() < 0.5 ? '#9ad8ff' : '#ffffff');
      }
      const cx = this.cx, sh = this.shakeAmp;
      cx.imageSmoothingEnabled = false; cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
      cx.drawImage(this.buf, sh ? Math.round((Math.random() - 0.5) * 2 * sh) : 0, sh ? Math.round((Math.random() - 0.5) * 2 * sh) : 0);
    },
    fastForward(sec) { const n = Math.ceil(sec / STEP_DT); this.ff = true; for (let i = 0; i < n; i++) this.update(STEP_DT); this.ff = false; }
  };

  /* ---------- 驅動 ---------- */
  let cur = null, raf = 0, last = 0, acc = 0, enabled = true, io = null;
  function loop(now) {
    raf = 0; if (!cur) return;
    const dt = Math.min(0.25, (now - last) / 1000); last = now; acc += dt; let n = 0;
    while (acc >= STEP_DT && n < 6) { cur.update(STEP_DT); acc -= STEP_DT; n++; }
    if (n) cur.render();
    sched();
  }
  function sched() { if (!raf && cur && cur.visible && enabled && !document.hidden) { raf = requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', () => { last = performance.now(); sched(); });

  window.PixelStage = {
    W, H,
    mount(canvas, spec, key, opts) {
      this.stop();
      cur = new Stage(canvas, spec, key, opts);
      if (!enabled) { cur.fastForward(1); cur.render(); }
      else { cur.render(); last = performance.now(); acc = 0; sched(); }
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(es => { es.forEach(e => { if (cur && e.target === cur.cv) { cur.visible = e.isIntersecting; last = performance.now(); sched(); } }); });
        io.observe(canvas);
      }
      return cur;
    },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; if (io) { io.disconnect(); io = null; } cur = null; },
    beat(kind) {
      if (!cur) return;
      cur.beat(kind);
      if (!enabled) { cur.fastForward(Math.max(1, cur.beatEnd - cur.t)); cur.render(); }
    },
    replay() { if (!cur) return; cur.replay(); if (!enabled) { cur.fastForward(Math.max(1, (cur.beatEnd || 0) - cur.t)); cur.render(); } else { last = performance.now(); sched(); } },
    setEnabled(v) { enabled = !!v; if (!cur) return; if (enabled) { last = performance.now(); sched(); } else { cur.fastForward(Math.max(0.5, (cur.beatEnd || 0) - cur.t)); cur.render(); } },
    input(d) { if (cur) cur.input(d); },
    walkTo(x) { if (cur) cur.walkTo(x); },
    pickAt(x) { return cur ? cur.pickAt(x) : null; },
    interact() { if (cur) cur.interact(); },
    current() { return cur; },
    dimMark(i) { if (cur) { cur.marks = cur.marks.filter(m => m.i !== i); if (cur.near === i) { cur.near = null; if (cur.opts.onNear) cur.opts.onNear(null); } } },
    remaining() { return cur && cur.beatEnd ? Math.max(0, cur.beatEnd - cur.t) : 0; },
    _Stage: Stage
  };
})();
