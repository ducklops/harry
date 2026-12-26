/* =========================================================================
   FOCUS — THE BACKGROUNDS
   home    the real jungle from the front page, live (weather, animals, all of it)
   canopy  above the treetops: sun, clouds, birds, monkeys in the leaves
   floor   the forest floor: dark and quiet, with ants, beetles and fireflies
   plain   one calm colour
   ========================================================================= */
(function (global) {
  'use strict';
  const K = JungleKit, T = K.TONES, A = K.A, FL = FocusLooks, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI;
  const PLAIN = { forest: ['#12301f', 'Forest'], night: ['#0b1622', 'Night'], lagoon: ['#1b4a5c', 'Lagoon'], bark: ['#46281c', 'Bark'], plum: ['#33244a', 'Plum'], sage: ['#a9bf9a', 'Sage'], paper: ['#efe9d8', 'Paper'] };
  const PHASE = { day: [1, 1, 1], golden: [1.07, 0.96, 0.82], dawn: [0.9, 0.82, 0.92], dusk: [0.8, 0.64, 0.76], night: [0.3, 0.38, 0.62] };
  const SKY = {
    day: [[0, '#4a8cc0'], [0.3, '#82bede'], [0.65, '#c6e4ec'], [1, '#f6f1cf']], golden: [[0, '#4a8cc0'], [0.35, '#a4d2e6'], [0.7, '#fff09a'], [1, '#f6aa3e']],
    dawn: [[0, '#25505e'], [0.3, '#7a90b0'], [0.55, '#e0a8f0'], [0.8, '#fff09a'], [1, '#f6d24a']], dusk: [[0, '#13293a'], [0.3, '#4a2a6a'], [0.5, '#7a46a8'], [0.72, '#e0503e'], [1, '#f6aa3e']],
    night: [[0, '#070e16'], [0.5, '#0b1622'], [0.85, '#13293a'], [1, '#1e4152']], dull: [[0, '#62789c'], [0.4, '#8ca4bf'], [0.75, '#aabed2'], [1, '#cad8e4']]
  };
  const WET = /drizzle|rain|heavy|storm/;
  const reduce = !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function lay(W, H, seed, fn, fin) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); fn(new K.Painter(c, seed), c); K.finalize(c, W, H, Object.assign({ dither: 16 }, fin)); return cv; }
  const animal = (id, make, w, list, tag) => FL.poses('bg-' + tag + id, make, w, list, { grade: 1, min: 5, outline: id === 'far' ? false : undefined });
  function rainDrops(W, H, n) { const a = Array.from({ length: n }, () => [Math.random() * W, Math.random() * H, 70 + Math.random() * 60]); return (c, dt, col) => { c.fillStyle = col; a.forEach((q) => { q[1] += q[2] * dt; q[0] += 6 * dt; if (q[1] > H) { q[1] = -5; q[0] = Math.random() * W; } c.fillRect(R(q[0]), R(q[1]), 1, 3); }); }; }

  /* ---------- the canopy ---------- */
  function canopy(W, H, env) {
    const ph = env.phase, wet = WET.test(env.wx), dull = wet || /overcast|fog|snow/.test(env.wx), tag = ph + (dull ? 'd' : ''), night = ph === 'night';
    K.setGrade({ mul: PHASE[ph].map((v) => v * (dull ? 0.82 : 1)), sat: dull ? 0.72 : night ? 0.8 : 1 });
    const sx = W * 0.74, sy = H * (ph === 'day' ? 0.2 : ph === 'night' ? 0.18 : 0.46), sr = H * 0.065;
    const sky = lay(W, H, 2, (P, c) => {
      P.vgrad(0, 0, W, H * 0.86, dull && !night ? SKY.dull : SKY[ph]);
      if (night && !dull) for (let i = 0; i < W * H / 240; i++) { c.fillStyle = P.r() > 0.85 ? '#fff09a' : P.r() > 0.5 ? '#e8f0f4' : '#96a8c4'; c.fillRect(R(P.r() * W), R(P.r() * H * 0.6), 1, 1); }
      if (!dull) { P.rgrad(sx, sy, H * 0.55, night ? [[0, 'rgba(198,228,236,.5)'], [1, 'rgba(198,228,236,0)']] : [[0, 'rgba(255,248,200,.95)'], [0.4, 'rgba(255,248,200,.4)'], [1, 'rgba(255,248,200,0)']]); P.circ(sx, sy, sr, night ? '#e8f0f4' : ph === 'dusk' ? '#f0803a' : '#fff6b8'); if (night) { P.circ(sx - sr * 0.35, sy + sr * 0.2, sr * 0.28, '#b6c2d6'); P.circ(sx + sr * 0.3, sy - sr * 0.3, sr * 0.18, '#cad8e4'); } else P.circ(sx, sy, sr * 0.78, ph === 'dusk' ? '#f6aa3e' : '#fffbe6'); }
    }, { grade: 0, dither: 26 });
    const ridge = lay(W, H, 3, (P) => { P.ridge(H * 0.66, H * 0.12, '#96a8c4', '#b6c2d6', W, 4); P.ridge(H * 0.72, H * 0.08, '#6a8aa4', '#8ca4bf', W, 9); }, { haze: 0.2, hazeColor: '#c6e4ec' });
    const treeLine = (seed, y, r, tone, amp, hz) => lay(W, H, seed, (P, c) => { for (let row = 0; row < 3; row++) for (let i = -1; i < W / (r * 0.62) + 1; i++) { const x = i * r * 0.62 + P.r() * 4; P.clump(x, y + row * r * 0.8 + S(x * 0.021 + seed) * amp + P.r() * r * 0.4, r * (0.8 + P.r() * 0.5), tone, [0.3, -1]); } c.fillStyle = tone[1]; c.fillRect(0, y + r * 2.8, W, H); }, { haze: hz, hazeColor: '#c6e4ec' });
    const far = treeLine(5, H * 0.72, 9, T.leafTeal, H * 0.02, 0.35), mid = treeLine(6, H * 0.8, 13, T.leafTeal, H * 0.03, 0.08);
    const near = lay(W, H, 7, (P, c) => {
      // two giants stand clear of the canopy
      [[0.1, 0.4, 1], [0.93, 0.5, 0.8]].forEach(([f, t, k]) => { const x = W * f; P.trunk(x, H * t, H + 4, 6 * k, 10 * k, T.bark); P.branch(x, H * (t + 0.13), x + (f < 0.5 ? 1 : -1) * W * 0.09, H * (t + 0.1), 3.5, T.bark, T.leafA); for (let i = 0; i < 26; i++) P.clump(x + (P.r() - 0.5) * W * 0.2 * k, H * t + (P.r() - 0.6) * H * 0.13, 7 + P.r() * 8, i % 3 ? T.leafA : T.leafB, [0.4, -1]); });
      for (let row = 0; row < 2; row++) for (let i = -1; i < W / 9 + 1; i++) P.clump(i * 9 + P.r() * 5, H * 0.93 + row * 12 + S(i * 0.5) * 4 + P.r() * 6, 11 + P.r() * 8, row ? T.leafA : T.leafB, [0.3, -1]);
      for (let i = 0; i < 9; i++) { const x = P.r() * W; P.bromeliad(x, H * 0.93 + S(x * 0.05) * 4, 5 + P.r() * 3, i % 2 ? T.red : ['#4a2a6a', '#7a46a8', '#b47ad8', '#e0a8f0', '#fff09a']); }
      for (let i = 0; i < 7; i++) P.frond(P.r() * W, H + 5, 18 + P.r() * 12, -PI / 2 + (P.r() - 0.5) * 1.6, T.leafMid, { leaf: 5 });
    });
    const clouds = Array.from({ length: dull ? 16 : 9 }, (_, i) => { const r = K.rng(40 + i), w = (0.05 + r() * 0.08) * W, cv = lay(R(w * 1.7), R(w * 0.9), 60 + i, (P) => P.cloud(w * 0.85, w * 0.55, w), { dither: 18, grade: 1 }); return { cv, x: r() * W * 1.3, y: H * (0.02 + r() * 0.36), v: 0.8 + r() * 1.8 }; });
    const flap = [{ '.p-w': 'scaleY(1)' }, { '.p-w': 'scaleY(-.6)' }], tiny = animal('far', A.bird, 7, flap, tag);
    const fl = [1, 0.45, -0.6, -0.15].map((k) => ({ '.p-w': `scale(1,${k})`, '.p-wf': `scale(1,${k * 0.9})` }));
    const big = [0, 4, 1, 2].map((i) => animal('fly' + i, () => FL.flyBird(FL.BIRDS[i]), H * 0.13, fl, tag));
    const sit = [['macaw', 0.165, 0.505, 0.075, -1.4], ['monkey', 0.135, 0.545, 0.12, 0], ['toucan', 0.865, 0.605, 0.1, 1]].map(([k, x, y, w, m]) => ({ im: animal(k, A[k], H * w, [{}, { '.p-head': 'rotate(9deg)' }, { '.p-head': 'rotate(-7deg)' }, { '.p-tail': 'rotate(9deg)', '.p-arm': 'rotate(14deg)' }], tag), x: W * x, y: H * y, k, m }));
    const drops = wet ? rainDrops(W, H, R(W * 0.5)) : null; let gust = 0; K.setGrade();
    return (c, t, dt) => {
      c.drawImage(sky, 0, 0);
      if (!dull && !night) { c.save(); c.translate(sx, sy); c.fillStyle = 'rgba(255,246,190,.16)'; for (let i = 0; i < 10; i++) { const a = i * PI / 5 + t * 0.02; c.beginPath(); c.moveTo(C(a) * sr * 1.3, S(a) * sr * 1.3); c.lineTo(C(a - 0.09) * H * 0.42, S(a - 0.09) * H * 0.42); c.lineTo(C(a + 0.09) * H * 0.42, S(a + 0.09) * H * 0.42); c.fill(); } c.restore(); }
      clouds.forEach((q) => { q.x += q.v * dt; if (q.x > W + 10) q.x = -q.cv.width - 10; c.drawImage(q.cv, R(q.x), R(q.y)); });
      c.drawImage(ridge, 0, 0);
      if (!night && !wet) for (let f = 0; f < 3; f++) for (let b = 0; b < 5; b++) { const p = (t * (0.012 + f * 0.004) + f * 0.37) % 1, x = p * (W + 80) - 40 - Math.abs(b - 2) * 7, y = H * (0.2 + f * 0.13) + (b - 2) * 5 + S(t * 0.8 + f) * 3; c.drawImage(tiny[(Math.floor(t * 5) + b) % 2], R(x), R(y)); }
      c.drawImage(far, 0, 0);
      if (!night) big.forEach((im, i) => { const per = 46 + i * 13, p = ((t + i * 17) % per) / per * 2.4; if (p > 1) return; const back = i % 2, x = back ? W + 20 - p * (W + 60) : p * (W + 60) - 30, y = H * (0.42 + i * 0.07) + S(p * 9 + i) * H * 0.03, glide = S(t * 0.9 + i) > 0.45, fr = im[glide ? 1 : Math.floor(t * 8 + i) % 4]; FL.blit(c, fr, x, y, { mid: true, flip: !!back }); });
      c.drawImage(mid, 0, 0); gust = S(t * 0.5) * 0.9;
      c.drawImage(near, R(gust * 0.6), 0);
      sit.forEach((a, i) => { const q = Math.floor(t * 0.9 + i * 2) % 7, im = a.im[q === 1 ? 1 : q === 4 ? 2 : q === 5 ? 3 : 0]; if (a.k === 'monkey') { c.save(); c.translate(R(a.x), R(a.y)); c.rotate(S(t * 1.1) * 0.12); c.drawImage(im, -R(im.width * 0.44), 0); c.restore(); } else FL.blit(c, im, a.x, a.y + im.height * (a.k === 'macaw' ? 0.42 : 0.16), { flip: a.m > 0 }); });
      if (night) for (let i = 0; i < 26; i++) { const a = t * 0.3 + i * 1.9; if ((a * 1.2) % 2 < 1.1) { c.fillStyle = '#e6ff7a'; c.fillRect(R((i * 61 + S(a) * 12) % W), R(H * (0.62 + (i * 29 % 36) / 100) + C(a) * 5), 1, 1); } }
      if (drops) drops(c, dt, night ? '#62789c' : '#c6e4ec');
    };
  }

  /* ---------- the forest floor ---------- */
  function floor(W, H, env) {
    const wet = WET.test(env.wx), g = { mul: [0.5, 0.6, 0.62], sat: 0.8 }, gy = H * 0.68; K.setGrade(g);
    const back = lay(W, H, 71, (P, c) => {
      P.vgrad(0, 0, W, H, [[0, '#0e2a22'], [0.5, '#12333a'], [0.7, '#1c4a40'], [1, '#0e2a22']]);
      P.rgrad(W * 0.5, H * 0.5, H * 0.75, [[0, 'rgba(110,170,150,.5)'], [1, 'rgba(110,170,150,0)']]);
      for (let i = 0; i < 9; i++) P.trunk(W * (i + 0.5) / 9 + (P.r() - 0.5) * 14, -4, gy + 2, 4 + P.r() * 4, 6 + P.r() * 5, T.barkCool, { moss: false });
      for (let i = 0; i < W / 7; i++) P.clump(P.r() * W, gy - P.r() * H * 0.14, 6 + P.r() * 8, T.leafTeal, [0, -1]);
      for (let i = 0; i < W / 9; i++) P.clump(P.r() * W, P.r() * H * 0.08, 9 + P.r() * 9, T.leafDeep, [0, 1]);
    }, { haze: 0.22, hazeColor: '#3a6a68' });
    const shroom = []; const front = lay(W, H, 73, (P, c) => {
      // buttress roots of a giant on each side
      [[0.04, 1], [0.97, -1]].forEach(([f, d]) => { const x = W * f, w = W * 0.075; P.trunk(x, -4, gy + 8, w, w * 1.25, T.bark); for (let k = 0; k < 4; k++) { const L = W * (0.07 + k * 0.045), y0 = gy - H * (0.3 - k * 0.055); c.fillStyle = T.bark[[1, 2, 1, 2][k]]; c.beginPath(); c.moveTo(x + d * w * 0.3, y0); c.quadraticCurveTo(x + d * L * 0.5, gy - 4, x + d * L * 1.3, gy + 9 + k * 5); c.lineTo(x, gy + 14 + k * 5); c.fill(); c.strokeStyle = T.bark[3]; c.lineWidth = 1; c.beginPath(); c.moveTo(x + d * w * 0.3, y0); c.quadraticCurveTo(x + d * L * 0.5, gy - 4, x + d * L * 1.3, gy + 9 + k * 5); c.stroke(); } for (let i = 0; i < 14; i++) P.clump(x + d * P.r() * W * 0.1, gy - P.r() * H * 0.5, 2 + P.r() * 5, T.leafA, [d * 0.5, -1]); });
      c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#46281c'; c.fillRect(0, gy + 3, W, H); c.globalCompositeOperation = 'source-over';
      // leaf litter
      for (let i = 0; i < W * 2.4; i++) { const x = P.r() * W, y = gy + 4 + Math.pow(P.r(), 0.8) * (H - gy), s = 1 + (y - gy) / (H - gy) * 3; P.ell(x, y, s * 1.5, s * 0.55, P.r() * 3, ['#301c14', '#5e3826', '#764a32', '#8e5e40', '#a87452', '#23542e', '#1e120c'][Math.floor(P.r() * 7)]); }
      // a fallen log
      const lx = W * 0.34, ly = H * 0.83, L = W * 0.24; P.line(lx, ly + 2, lx + L, ly - 1, H * 0.062, T.bark[0]); P.line(lx, ly, lx + L, ly - 3, H * 0.052, T.bark[1]); P.line(lx, ly - H * 0.014, lx + L, ly - 3 - H * 0.014, H * 0.012, T.bark[3]); P.ell(lx - 1, ly, H * 0.018, H * 0.028, 0, '#d8a888'); P.ell(lx - 1, ly, H * 0.011, H * 0.018, 0, '#8e5e40'); for (let i = 0; i < 12; i++) P.clump(lx + 6 + P.r() * (L - 10), ly - H * 0.028, 2 + P.r() * 3, T.leafMid, [0, -1]);
      [[0.4, 0.795, 5], [0.43, 0.79, 3.5], [0.7, 0.8, 6], [0.735, 0.815, 4], [0.19, 0.86, 5], [0.84, 0.9, 6], [0.62, 0.93, 5]].forEach(([fx, fy, s]) => { const x = W * fx, y = H * fy; P.line(x, y, x, y - s * 1.3, Math.max(1.4, s * 0.35), '#c6e4ec'); c.fillStyle = '#3aa8b8'; c.beginPath(); c.arc(x, y - s * 1.2, s, PI, 0); c.fill(); c.fillStyle = '#8ad8ee'; c.beginPath(); c.arc(x - s * 0.2, y - s * 1.25, s * 0.55, PI, 0); c.fill(); shroom.push([x, y - s * 1.4, s]); });
      for (let i = 0; i < 16; i++) { const x = P.r() * W; P.frond(x, H + 3, 14 + P.r() * 16, -PI / 2 + (P.r() - 0.5) * 1.7, i % 3 ? T.leafA : T.leafB, { leaf: 4 }); }
      for (let i = 0; i < 8; i++) P.frond(P.r() * W, gy + 6, 9 + P.r() * 9, -PI / 2 + (P.r() - 0.5) * 1.8, T.leafA, { leaf: 3 });
    });
    const frog = animal('frog', A.frog, H * 0.075, [{}, { '.p-pouch': 'scale(1.6)' }, { '.p-lids': 'scale(1,.2)' }], 'fl'), tort = animal('turtle', A.turtle, H * 0.13, [{}, { '.p-head': 'translate(3,0)' }], 'fl');
    const line = (x) => gy + H * 0.07 + S(x * 0.045) * 3 + x / W * H * 0.05, drops = wet ? rainDrops(W, H, R(W * 0.14)) : null, eyes = [[0.24, 0.5], [0.57, 0.44], [0.78, 0.53]]; K.setGrade();
    const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
    return (c, t, dt) => {
      c.drawImage(back, 0, 0);
      eyes.forEach(([x, y], i) => { const k = (t * 0.11 + i * 0.37) % 1; if (k > 0.45 || (t * 1.1 + i) % 4 < 0.16) return; c.globalAlpha = Math.min(1, k * 8, (0.45 - k) * 8); px(c, W * x, H * y, 2, 2, '#e8c83a'); px(c, W * x + 5, H * y, 2, 2, '#e8c83a'); c.globalAlpha = 1; });
      c.drawImage(front, 0, 0);
      shroom.forEach(([x, y, s], i) => { const a = 0.1 + 0.08 * S(t * 0.7 + i * 1.7); c.fillStyle = `rgba(138,216,238,${a})`; [2.6, 1.7].forEach((q) => { c.beginPath(); c.arc(x, y, s * q, 0, 7); c.fill(); }); });
      // leafcutter ants, one after another
      const n = Math.floor(W / 15); for (let i = 0; i < n; i++) { const x = W + 8 - ((t * 5.5 + i * 15.5) % (W + 24)), y = line(x), l = (Math.floor(t * 7) + i) % 2; px(c, x, y, 2, 1, '#7a2a16'); px(c, x + 3, y, 2, 2, '#7a2a16'); px(c, x - 2, y, 1, 1, '#a83a1e'); px(c, x + l, y + 1, 1, 1, '#301c14'); px(c, x + 3 - l, y + 2, 1, 1, '#301c14'); if (i % 3 !== 1) { px(c, x - 1, y - 4, 4, 3, '#2c883a'); px(c, x, y - 4, 2, 1, '#82d044'); } }
      // a beetle, a snail and a tortoise, all in no hurry
      { const p = (t * 0.012) % 1, x = p * (W + 30) - 15, y = H * 0.925 + S(x * 0.08) * 3, l = Math.floor(t * 6) % 2; px(c, x - 4, y - 4, 8, 4, '#1a4a6e'); px(c, x - 3, y - 5, 6, 1, '#2a7ae0'); px(c, x - 2, y - 4, 2, 1, '#8ad8ee'); px(c, x + 4, y - 3, 2, 2, '#0b1622'); px(c, x + 6, y - 4, 1, 1, '#0b1622'); [-3, 0, 3].forEach((q, i) => px(c, x + q + ((i + l) % 2), y, 1, 1, '#0b1622')); }
      { const x = W * 0.46 + ((t * 0.7) % (W * 0.1)), y = H * 0.8 - (x - W * 0.34) / (W * 0.24) * 3; px(c, x - 5, y - 1, 11, 2, '#c8a878'); px(c, x + 5, y - 4, 1, 3, '#c8a878'); px(c, x + 7, y - 4, 1, 3, '#c8a878'); px(c, x - 4, y - 7, 7, 6, '#8e4a3a'); px(c, x - 3, y - 8, 5, 1, '#8e4a3a'); px(c, x - 2, y - 6, 3, 3, '#c28c68'); px(c, x - 1, y - 5, 1, 1, '#5a2a1e'); }
      { const p = (t * 0.006 + 0.3) % 1; FL.blit(c, tort[Math.floor(t * 1.2) % 2], p * (W + 60) - 30, H * 0.985 - Math.abs(S(t * 1.8))); }
      { const q = Math.floor(t * 1.1) % 8; FL.blit(c, frog[q === 1 || q === 2 ? 1 : q === 6 ? 2 : 0], W * 0.56, H * 0.905); }
      for (let i = 0; i < 24; i++) { const a = t * 0.25 + i * 2.3, on = (a * 1.1) % 2; if (on < 1.1) { const x = (i * 67 + S(a) * 16 + 30) % W, y = H * (0.34 + (i * 31 % 50) / 100) + C(a * 1.3) * 8; c.globalAlpha = Math.min(1, on * 5, (1.1 - on) * 5); px(c, x - 1, y - 1, 3, 3, 'rgba(214,255,90,.28)'); px(c, x, y, 1, 1, '#e6ff7a'); c.globalAlpha = 1; } }
      if (drops) drops(c, dt, 'rgba(140,190,205,.6)');
    };
  }

  /** o: { id, time, wx, plain }, live: () => ({ phase, wx }) for “match London / Liverpool” */
  function Backdrop(host, live) {
    let key = '', draw = null, cv = null, c = null, W = 0, H = 0, last = 0, cur = null, frame = null, size = '';
    function build() {
      if (cur.id === 'home') return;
      const L = live(), env = { phase: cur.time === 'live' ? L.phase : cur.time, wx: cur.wx === 'live' ? L.wx : cur.wx }, k = [cur.id, env.phase, WET.test(env.wx), innerWidth, innerHeight].join(); if (k === size && draw) return; size = k;
      const px = Math.max(2, Math.min(5, R(Math.min(innerWidth, innerHeight) / 210))); W = Math.ceil(innerWidth / px); H = Math.ceil(innerHeight / px);
      if (!cv || !cv.isConnected) { cv = document.createElement('canvas'); host.innerHTML = ''; host.appendChild(cv); c = cv.getContext('2d'); }
      cv.width = W; cv.height = H; cv.style.width = W * px + 'px'; cv.style.height = H * px + 'px'; c.imageSmoothingEnabled = false;
      draw = (cur.id === 'floor' ? floor : canopy)(W, H, env); draw(c, performance.now() / 1000, 0);
    }
    setInterval(() => { if (!draw || document.hidden || reduce || host.classList.contains('off')) return; const n = performance.now(); draw(c, n / 1000, Math.min(0.2, (n - last) / 1000)); last = n; }, 110);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (cur && draw) build(); }, 300); });
    return {
      set(o) {
        const k = JSON.stringify(o); if (k === key) return; key = k; cur = o; document.body.dataset.scene = o.id;
        if (o.id === 'plain') { draw = null; frame = null; size = ''; host.innerHTML = ''; host.style.background = (PLAIN[o.plain] || PLAIN.forest)[0]; return; }
        host.style.background = '#0e2a22';
        if (o.id === 'home') {
          draw = null; size = ''; const q = new URLSearchParams({ scene: '1' }); if (o.time !== 'live') q.set('time', o.time); if (o.wx !== 'live') q.set('weather', o.wx);
          host.innerHTML = ''; frame = document.createElement('iframe'); frame.src = '../?' + q; frame.title = 'The jungle'; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); host.appendChild(frame); return;
        }
        frame = null; build();
      },
      refresh() { if (cur && draw) build(); },
      /** the front page's jungle tilts with the mouse; pass the movement through */
      tilt(e) { if (frame && frame.contentWindow) try { frame.contentWindow.dispatchEvent(new PointerEvent('pointermove', { clientX: e.clientX, clientY: e.clientY })); } catch (x) { /* not loaded yet */ } }
    };
  }
  function thumb(id, plain) {
    const W = 150, H = 88, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    if (id === 'plain') { c.fillStyle = (PLAIN[plain] || PLAIN.forest)[0]; c.fillRect(0, 0, W, H); } else if (id !== 'home') (id === 'floor' ? floor : canopy)(W, H, { phase: 'day', wx: 'clear' })(c, 12, 0);
    return cv;
  }
  global.FocusBackdrop = { Backdrop, PLAIN, thumb };
})(window);
