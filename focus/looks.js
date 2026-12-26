/* =========================================================================
   FOCUS — THE TIMER LOOKS
   Every look is a small pixel scene that shows how far through a timer is:
   races (sloths, frogs, birds), hunts (jaguar, snake), a rain pool and the
   branch clock. Each has its own place to live in.

   A look is  make(W, H, o) → { draw(c, s), tags }
     s.p    0 … 1 how far through          s.t    seconds, for idle movement
     s.done seconds since it finished, or null while it's running
     s.fx   { pop(text, x, y, cls), sfx(name), shake(n) }
   ========================================================================= */
(function (global) {
  'use strict';
  const K = JungleKit, T = K.TONES, A = K.A, PI = Math.PI, S = Math.sin, C = Math.cos;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, R = Math.round;
  const ease = (k) => k * k * (3 - 2 * k);
  const O = (x, y) => `style="transform-origin:${x}px ${y}px"`;
  const svg = (vb, s) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;

  /* =====================================================================
     THE CAST — drawn in the same way as the rest of the jungle's animals
     ===================================================================== */
  const frogSit = (o) => svg('0 0 64 48', `
    <path d="M6 45 H26" stroke="${o.toe}" stroke-width="4" stroke-linecap="round"/>
    <path d="M10 34 C10 20 28 12 42 14 C56 16 61 26 55 32 C46 40 22 42 10 34Z" fill="${o.c}"/>
    <g class="p-pouch" ${O(48, 34)}><path d="M26 38 C36 40 50 37 57 29 C55 40 38 45 26 38Z" fill="${o.belly}"/></g>
    <ellipse cx="19" cy="34" rx="13" ry="9" fill="${o.d}"/>
    <path d="M42 34 L45 44 H54" stroke="${o.d}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M47 45 H56" stroke="${o.toe}" stroke-width="3" stroke-linecap="round"/>
    ${o.spot ? `<circle cx="26" cy="22" r="3.4" fill="${o.spot}"/><circle cx="36" cy="26" r="2.8" fill="${o.spot}"/><circle cx="18" cy="30" r="3" fill="${o.spot}"/>` : ''}
    <circle cx="46" cy="14" r="7.5" fill="${o.c}"/><circle cx="47.5" cy="13" r="5.2" fill="${o.eye}"/>
    <g class="p-eyes"><rect x="47.5" y="11" width="4" height="4" fill="#0a0a0a"/></g>`);
  const frogLeap = (o) => svg('0 0 92 48', `
    <path d="M28 26 L12 34 L2 45" stroke="${o.d}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="3" cy="45" r="3" fill="${o.toe}"/>
    <path d="M22 28 C32 12 58 8 72 14 C82 18 82 27 73 29 C58 34 38 36 22 28Z" fill="${o.c}"/>
    <path d="M36 32 C52 35 68 33 76 26 C74 36 50 40 36 32Z" fill="${o.belly}"/>
    <path d="M64 28 L76 34 L86 32" stroke="${o.d}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="87" cy="32" r="2.6" fill="${o.toe}"/>
    ${o.spot ? `<circle cx="42" cy="20" r="3.4" fill="${o.spot}"/><circle cx="52" cy="24" r="2.8" fill="${o.spot}"/>` : ''}
    <circle cx="66" cy="12" r="7.5" fill="${o.c}"/><circle cx="67.5" cy="11" r="5.2" fill="${o.eye}"/><rect x="69" y="9" width="4" height="4" fill="#0a0a0a"/>`);
  const FROGS = [
    { name: 'Ribbit', c: '#5ad23e', d: '#2a6ad0', belly: '#ece8c8', toe: '#f07a1c', eye: '#e0201e' },
    { name: 'Blueberry', c: '#2a7ae0', d: '#1a4a9e', belly: '#8ad8ee', toe: '#1a4a9e', eye: '#bfeff8', spot: '#0f1f4e' },
    { name: 'Bumble', c: '#f6d24a', d: '#2a2018', belly: '#fff09a', toe: '#f6aa3e', eye: '#ffffff', spot: '#1e120c' },
    { name: 'Chilli', c: '#e0503e', d: '#25408e', belly: '#f0a08a', toe: '#25408e', eye: '#fff09a', spot: '#8c1a28' },
    { name: 'Minty', c: '#4cd8b0', d: '#1f8a72', belly: '#e2f0e6', toe: '#f6d24a', eye: '#2a2018', spot: '#1f6a5a' },
    { name: 'Plum', c: '#b47ad8', d: '#7a46a8', belly: '#f0d8f8', toe: '#f6aa3e', eye: '#fff09a', spot: '#4a2a6a' }
  ];

  const BEAK = {
    toucan: '<path d="M98 47 C112 40 130 46 132 58 C120 63 108 63 98 61Z" fill="#f08a1c"/><path d="M98 47 C112 40 130 46 132 56 C120 50 108 50 99 53Z" fill="#7cc83e"/><path d="M124 46 C130 49 132 53 132 58 L125 60Z" fill="#c8282a"/>',
    hook: '<path d="M99 48 C111 47 115 57 108 66 C106 60 103 59 98 59Z" fill="#2a2018"/>',
    pale: '<path d="M99 48 C111 47 115 57 108 66 C106 60 103 59 98 59Z" fill="#e8e2d2"/>',
    small: '<path d="M99 51 L111 56 L99 60Z" fill="#f6d24a"/>'
  };
  const flyBird = (o) => svg('0 0 134 110', `
    <g class="p-wf" ${O(62, 56)}><path d="M50 58 C38 28 48 10 60 4 C72 20 78 40 76 56Z" fill="${o.wd}"/></g>
    <g class="p-tail" ${O(38, 60)}><path d="M42 54 L${36 - o.tail} ${60} L${32 - o.tail} ${66} L44 66Z" fill="${o.t || o.wd}"/><path d="M42 60 L${40 - o.tail} ${67} L44 66Z" fill="${o.tip}"/></g>
    <ellipse cx="62" cy="60" rx="29" ry="12" fill="${o.c}"/>
    <path d="M42 66 C54 74 78 74 90 62 C80 68 58 70 42 66Z" fill="${o.belly}"/>
    ${o.crest ? `<ellipse cx="96" cy="44" rx="11" ry="8" fill="${o.crest}"/>` : ''}
    <circle cx="90" cy="54" r="11" fill="${o.head || o.c}"/>
    <path d="M90 50 C97 48 101 52 100 60 C94 62 90 58 90 50Z" fill="${o.face}"/>
    ${BEAK[o.beak]}
    <rect x="92" y="50" width="4.5" height="4.5" fill="#0a0a0a"/>
    <g class="p-w" ${O(64, 58)}><path d="M50 60 C32 32 36 12 50 2 C56 8 64 10 68 14 C76 28 82 44 80 60Z" fill="${o.w}"/><path d="M41 24 C40 14 44 6 50 2 C56 8 64 10 68 14 L66 22 C58 18 48 18 41 24Z" fill="${o.tip}"/><path d="M54 58 C46 44 44 36 48 28 C60 32 70 44 76 58Z" fill="${o.wm || o.c}"/></g>`);
  const BIRDS = [
    { name: 'Rio', c: '#c8262a', w: '#2a62c8', wm: '#f2c62a', wd: '#8c1a28', tip: '#1a4a9e', belly: '#e0503e', face: '#f2efe6', beak: 'pale', tail: 34, t: '#c8262a' },
    { name: 'Tico', c: '#1c1d22', w: '#2e3640', wm: '#1c1d22', wd: '#0f1012', tip: '#58646e', belly: '#c8282a', face: '#f2d23a', beak: 'toucan', tail: 20 },
    { name: 'Kiwi', c: '#3aac48', w: '#23883e', wm: '#52c85a', wd: '#164c2e', tip: '#2a5ec8', belly: '#a2de52', face: '#f2d22a', beak: 'pale', tail: 16 },
    { name: 'Mango', c: '#f08a1c', w: '#2a2018', wm: '#f6aa3e', wd: '#1e120c', tip: '#8a949c', belly: '#f6d24a', face: '#f08a1c', beak: 'small', crest: '#f6702a', tail: 12 },
    { name: 'Azul', c: '#2a7ae0', w: '#1a4a9e', wm: '#58b8da', wd: '#13294a', tip: '#f6d24a', belly: '#f6d24a', face: '#f2efe6', beak: 'hook', tail: 34 },
    { name: 'Jade', c: '#14957a', w: '#0f6a58', wm: '#4cd8b0', wd: '#0e4a3a', tip: '#8ad8ee', belly: '#c02a36', face: '#14957a', beak: 'small', tail: 40, t: '#14957a' }
  ];

  const SLOTHS = [
    { name: 'Moss', f: '#8a7a62', g: '#a3927a', s: '#e0503e' }, { name: 'Dozy', f: '#6e6250', g: '#8e8068', s: '#58b8da' },
    { name: 'Biscuit', f: '#a88858', g: '#c8a878', s: '#7a46a8' }, { name: 'Pebble', f: '#7a8088', g: '#98a0a8', s: '#f6d24a' },
    { name: 'Fern', f: '#74805a', g: '#94a078', s: '#f08a1c' }, { name: 'Turbo', f: '#7a5a48', g: '#9a7a64', s: '#4cc84a' }
  ];
  const slothSVG = (o) => A.sloth().replace(/#8a7a62/g, o.f).replace(/#a3927a/g, o.g)
    .replace('<g class="p-head"', `<path d="M141 46 C134 58 136 78 146 88" stroke="${o.s}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M140 84 L130 98" stroke="${o.s}" stroke-width="7" stroke-linecap="round"/><g class="p-head"`);

  const catSVG = () => {
    const r = K.rng(11); let spots = '';
    for (let i = 0; i < 20; i++) { const x = 40 + r() * 108, y = 42 + r() * 18, s = 2.4 + r() * 2.2; spots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="#b8742a" stroke="#2a1a0e" stroke-width="2"/>`; }
    const leg = (cls, x, col) => `<g class="${cls}" ${O(x, 58)}><path d="M${x} 58 L${x + 3} 76 L${x - 1} 91 H${x + 7}" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
    return svg('0 0 216 100', `
      <g class="p-tail" ${O(32, 48)}><path d="M32 48 C14 46 4 58 6 72 C7 80 14 82 18 78" stroke="#d8963a" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M32 48 C14 46 4 58 6 72 C7 80 14 82 18 78" stroke="#2a1a0e" stroke-width="8" stroke-dasharray="3 9" fill="none"/></g>
      ${leg('p-l2', 142, '#a8702a')}${leg('p-l4', 58, '#a8702a')}
      <path d="M26 50 C30 34 58 36 84 40 C112 38 136 24 160 34 C172 44 166 66 150 68 L50 70 C32 72 22 62 26 50Z" fill="#d8963a"/>
      <path d="M46 67 C80 72 130 70 154 64" stroke="#f0d8a8" stroke-width="5" stroke-linecap="round"/>
      ${spots}
      ${leg('p-l1', 150, '#d8963a')}${leg('p-l3', 44, '#d8963a')}
      <g class="p-head" ${O(160, 46)}>
        <circle cx="168" cy="26" r="6" fill="#d8963a"/><circle cx="186" cy="24" r="6" fill="#d8963a"/>
        <g class="p-jaw" ${O(182, 54)}><path d="M180 52 L204 54 L198 63 L184 62Z" fill="#8c1a28"/><path d="M182 58 L203 58 L197 66 L184 65Z" fill="#f0d8a8"/></g>
        <circle cx="180" cy="42" r="18" fill="#d8963a"/><circle cx="172" cy="32" r="2" fill="#2a1a0e"/><circle cx="182" cy="29" r="2" fill="#2a1a0e"/><circle cx="168" cy="42" r="2" fill="#2a1a0e"/>
        <ellipse cx="195" cy="47" rx="11" ry="8" fill="#f0d8a8"/><path d="M200 40 h7 l-2 6z" fill="#8a3a32"/>
        <rect x="182" y="35" width="8" height="4.6" fill="#d8f04a"/><rect x="186" y="35" width="2.6" height="4.6" fill="#0a0a0a"/>
        <path d="M181 33 L192 35" stroke="#2a1a0e" stroke-width="2.6"/>
      </g>`);
  };
  const capySVG = () => svg('0 0 144 104', `
    <path d="M34 76 v20 M92 74 v22" stroke="#6a4428" stroke-width="11" stroke-linecap="round"/>
    <path d="M10 58 C10 32 40 24 70 26 C94 26 106 36 106 54 C106 76 90 82 60 82 L28 82 C14 80 10 72 10 58Z" fill="#9a6a3e"/>
    <path d="M22 42 C40 30 70 30 90 34" stroke="#b88a58" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M24 76 v20 M82 76 v20" stroke="#83562f" stroke-width="11" stroke-linecap="round"/>
    <g class="p-head" ${O(94, 48)}>
      <circle cx="98" cy="20" r="5.5" fill="#6a4428"/>
      <path d="M86 32 C90 18 110 16 122 26 L134 34 C140 42 138 56 128 58 L104 62 C90 60 82 46 86 32Z" fill="#a87646"/>
      <path d="M126 30 L137 38 C140 44 138 50 136 52 L126 46Z" fill="#5e3a22"/>
      <g class="p-eyes"><rect x="108" y="28" width="5" height="5" fill="#0a0705"/></g>
      <path d="M118 54 q8 2 14 -2" stroke="#5e3a22" stroke-width="2.4" fill="none"/>
    </g>`);
  const mouseSVG = () => svg('0 0 72 52', `
    <path d="M14 42 C2 44 -1 30 8 22" stroke="#d8a088" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="29" cy="34" rx="18" ry="14" fill="#a87452"/><ellipse cx="33" cy="41" rx="12" ry="6" fill="#ecd8c0"/>
    <path d="M18 48 h10 M36 48 h8" stroke="#d8a088" stroke-width="4" stroke-linecap="round"/>
    <g class="p-head" ${O(42, 32)}>
      <circle cx="41" cy="14" r="8.5" fill="#a87452"/><circle cx="41" cy="14" r="5" fill="#e0a090"/>
      <circle cx="49" cy="27" r="11" fill="#a87452"/><path d="M55 21 L70 30 L55 36Z" fill="#a87452"/><circle cx="69" cy="30" r="2.6" fill="#e0708a"/>
      <g class="p-eyes"><rect x="52" y="22" width="5" height="5" fill="#0a0705"/></g>
    </g>
    <circle cx="60" cy="42" r="5" fill="#f6d24a"/><path d="M48 40 L56 42" stroke="#d8a088" stroke-width="3.4" stroke-linecap="round"/>`);

  /** pre-draws one animal in several poses; each pose = { '.p-x': 'rotate(…)' } */
  const cache = new Map(); let uid = 0;
  function poses(id, make, w, list, o = {}) {
    const key = id + ':' + R(w) + ':' + list.length; if (cache.has(key)) return cache.get(key);
    const kind = 'fx_' + (++uid); A[kind] = make;
    const sp = new K.Sprite(kind, Math.max(o.min || 8, w), Object.assign({ pad: 1, grade: 0 }, o));
    const out = list.map((parts) => { const src = sp.render({ parts: parts || {}, op: {} }), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; });
    delete A[kind]; if (cache.size > 160) cache.clear(); cache.set(key, out); return out;
  }
  /** a painted, pixel-finished layer */
  function layer(W, H, seed, fn, fin) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
    fn(new K.Painter(c, seed), c); K.finalize(c, W, H, Object.assign({ dither: 14, grade: 0 }, fin)); return cv;
  }
  const blit = (c, img, x, y, o = {}) => {     // x = centre, y = feet
    c.save(); c.translate(R(x), R(y)); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); if (o.sx || o.sy) c.scale(o.sx || 1, o.sy || 1);
    c.drawImage(img, -Math.floor(img.width / 2), o.mid ? -Math.floor(img.height / 2) : -img.height + 1); c.restore();
  };
  const dot = (c, x, y, s, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), s, s); };

  /* bits that fly: fur, feathers, splashes, petals, dust */
  function Bits() { this.a = []; }
  Bits.prototype.add = function (n, x, y, cols, o = {}) { for (let i = 0; i < n; i++) this.a.push({ x, y, vx: (Math.random() - 0.5) * (o.vx || 90) + (o.dx || 0), vy: -(o.up == null ? 20 : o.up) - Math.random() * (o.vy == null ? 60 : o.vy), col: cols[Math.random() * cols.length | 0], life: (o.life || 2) * (0.6 + Math.random() * 0.6), s: Math.random() < 0.3 ? 2 : 1, g: o.g == null ? 150 : o.g, floor: o.floor }); };
  Bits.prototype.draw = function (c, dt) {
    this.a = this.a.filter((q) => (q.life -= dt) > 0);
    for (const q of this.a) { q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.floor && q.y > q.floor) { q.y = q.floor; q.vx *= 0.4; q.vy = 0; } c.globalAlpha = Math.min(1, q.life * 2); dot(c, q.x, q.y, q.s, q.col); } c.globalAlpha = 1;
  };
  const LEAVES = ['#4cae3a', '#82d044', '#c2ea6a', '#237438'], PETALS = ['#f6d24a', '#e0a8f0', '#f0803a', '#ffffff', '#e0503e'];

  /* =====================================================================
     RACES — everyone speeds up and slows down differently, nobody goes
     backwards, and the winner crosses the line exactly as time runs out.
     The same seed always gives the same race (so groups see the same one).
     ===================================================================== */
  function race(seed, n) {
    const r = K.rng(seed * 7919 + 13), win = Math.floor(r() * n), N = 160, out = [];
    for (let i = 0; i < n; i++) {
      const f = i === win ? 1 : 0.8 + r() * 0.145, w = [0, 1, 2, 3].map((k) => [1.5 + r() * 2 + k * 3.1, r() * 6.28, 0.5 / (1 + k * 0.35)]), cum = [0];
      for (let k = 1; k <= N; k++) { const u = k / N; let v = 1; w.forEach(([q, ph, a]) => { v += a * S(u * q * 6.28 + ph); }); cum.push(cum[k - 1] + Math.max(0.12, v)); }
      out.push((p) => { const q = clamp(p) * N, a = Math.floor(q), b = Math.min(N, a + 1); return f * lerp(cum[a], cum[b], q - a) / cum[N]; });
    }
    return { win, pos: out };
  }
  const nameOf = (o, list, i) => (o.names && o.names[i]) || list[i].name;
  function winText(o, list, i, s, x, y) { s.fx.pop(`${nameOf(o, list, i)} wins!`, x, y, 'green'); s.fx.sfx('win'); }

  /* ---------- sloth race: hand over hand along vines, high in the canopy ---------- */
  function slothRace(W, H, o) {
    const n = o.count, Rc = race(o.seed, n), top = H * 0.17, lane = (H * 0.84 - top) / n, w = Math.min(lane * 1.62, W * 0.2), curves = [];
    const bg = layer(W, H, 5, (P, c) => {
      P.vgrad(0, 0, W, H, [[0, '#c6e4ec'], [0.5, '#8ac0a8'], [1, '#2e606a']]);
      P.rgrad(W * 0.6, 0, H * 1.1, [[0, 'rgba(255,251,220,.95)'], [1, 'rgba(255,251,220,0)']]);
      for (let i = 0; i < W / 7; i++) P.clump(P.r() * W, H * (0.75 + P.r() * 0.3), 9 + P.r() * 10, T.leafTeal, [0, -1]);
      [0.2, 0.46, 0.74].forEach((f) => P.trunk(W * f, -4, H + 4, 5, 7, T.barkCool, { moss: false }));
      for (let i = 0; i < W / 9; i++) P.clump(P.r() * W, P.r() * H * 0.1, 8 + P.r() * 8, T.leafTeal, [0, 1]);
    }, { haze: 0.35, hazeColor: '#c6e4ec' });
    const fg = layer(W, H, 9, (P) => {
      P.trunk(W * 0.02, -4, H + 4, 12, 15, T.bark); P.trunk(W * 0.985, -4, H + 4, 12, 15, T.bark);
      for (let i = 0; i < n; i++) {
        const y = top + lane * i, sag = 3 + P.r() * 4;
        curves.push(P.liana([[-5, y], [W * 0.3, y + sag], [W * 0.7, y + sag], [W + 5, y]], 2.6, ['#0b1622', '#2a2018', '#4a3a2a', '#6e5a40', '#9a8460'], { wind: 14, windTone: T.leafMid, leaves: R(W / 45), leafTone: T.leafA }));
        const fx = W * 0.94, fy = curves[i]((fx + 5) / (W + 10))[1];     // hibiscus at the finish
        P.clump(fx, fy, 4, T.leafB, [0, -1]);
        for (let k = 0; k < 5; k++) P.circ(fx + C(k * 1.257) * 2.6, fy + S(k * 1.257) * 2.6, 2.1, k % 2 ? '#e0503e' : '#c02a36'); P.circ(fx, fy, 1.4, '#f6d24a');
      }
      for (let i = 0; i < 10; i++) { P.clump(P.r() * W * 0.09, P.r() * H, 5 + P.r() * 5, T.leafA, [0.5, -1]); P.clump(W - P.r() * W * 0.03, P.r() * H, 4 + P.r() * 4, T.leafA, [-0.5, -1]); }
    });
    const sw = [[-14, 10], [0, 0], [12, -10], [0, 0]], list = [];
    for (let b = 0; b < 2; b++) sw.forEach(([a, d]) => list.push({ '.p-fl': `rotate(${a}deg)`, '.p-br': `rotate(${a * 0.8}deg)`, '.p-fr': `rotate(${d}deg)`, '.p-bl': `rotate(${d * 0.8}deg)`, '.p-head': `rotate(${b ? 12 : 0}deg)` }));
    const rs = SLOTHS.slice(0, n).map((d, i) => ({ d, i, im: poses('sloth' + i, () => slothSVG(d), w, list), x: 0, y: 0 }));
    const x0 = W * 0.09 + w / 2, x1 = W * 0.94 - w * 0.42, bits = new Bits(); let won = false;
    return {
      tags: rs.map((r) => ({ name: nameOf(o, SLOTHS, r.i), half: w * 0.5, at: () => [r.x, r.y + r.im[0].height * 0.5] })),
      draw(c, s) {
        c.drawImage(bg, 0, 0); c.drawImage(fg, 0, 0);
        rs.forEach((r) => {
          r.x = lerp(x0, x1, Rc.pos[r.i](s.p)); const q = curves[r.i]((r.x + 5) / (W + 10)); r.y = q[1];
          const g = Math.floor(r.x * 0.55 + r.i) % 4, look = (s.t * 0.4 + r.i * 1.7) % 5 < 1 ? 4 : 0, im = r.im[g + look];
          const party = s.done != null && r.i === Rc.win ? S(s.t * 9) * 0.12 : S(s.t * 0.9 + r.i) * 0.02;
          c.save(); c.translate(R(r.x), R(r.y)); c.rotate(party); c.drawImage(im, -Math.floor(im.width / 2), -R(im.height * 0.09)); c.restore();
        });
        if (s.done != null && !won) { won = true; const r = rs[Rc.win]; bits.add(40, r.x + w * 0.4, r.y, PETALS, { g: 60, life: 3 }); winText(o, SLOTHS, r.i, s, W / 2, H * 0.45); }
        if (s.done == null) won = false; bits.draw(c, s.dt);
      }
    };
  }

  /* ---------- frog race: lily pad to lily pad across a pond ---------- */
  function frogRace(W, H, o) {
    const n = o.count, Rc = race(o.seed, n), top = H * 0.34, lane = (H * 0.93 - top) / n, w = Math.min(lane * 1.25, W * 0.1), hopL = Math.max(w * 1.05, W / 16);
    const x0 = W * 0.07, hops = Math.max(4, Math.floor((W * 0.93 - x0) / hopL)), px = (k) => x0 + (W * 0.93 - x0) * k / hops, ly = (i) => top + lane * (i + 0.82);
    const pad = (P, x, y, rx, tone) => { P.ell(x, y + 1, rx, rx * 0.36, 0, '#13404e'); P.ell(x, y, rx, rx * 0.34, 0, tone[1]); P.ell(x - 1, y - 0.6, rx * 0.8, rx * 0.22, 0, tone[2]); P.c.fillStyle = tone[3]; P.c.fillRect(R(x - rx * 0.5), R(y - 1), R(rx * 0.6), 1); };
    const lotus = (P, x, y, s) => { for (let k = -2; k <= 2; k++) P.ell(x + k * s * 0.42, y - s * 0.5 + Math.abs(k) * s * 0.14, s * 0.3, s * 0.62, k * 0.42, k % 2 ? '#f0a0c8' : '#f8d0e4'); P.circ(x, y - s * 0.35, s * 0.24, '#f6d24a'); };
    const bg = layer(W, H, 14, (P, c) => {
      P.vgrad(0, 0, W, H * 0.34, [[0, '#a4d2e6'], [1, '#e2f0e6']]);
      for (let i = 0; i < W / 6; i++) P.clump(P.r() * W, H * (0.1 + P.r() * 0.12), 8 + P.r() * 9, T.leafTeal, [0, -1]);
      for (let i = 0; i < W / 9; i++) P.clump(P.r() * W, H * 0.24 + P.r() * 3, 5 + P.r() * 5, T.leafA, [0, -1]);
      for (let i = 0; i < W / 7; i++) { const x = P.r() * W, h = 12 + P.r() * 16; P.line(x, H * 0.29, x + (P.r() - 0.5) * 5, H * 0.29 - h, 1.2, i % 2 ? '#3a9c3a' : '#1c6034'); if (i % 3 === 0) P.line(x, H * 0.29 - h, x, H * 0.29 - h - 5, 2.4, '#764a32'); }
      P.vgrad(0, H * 0.28, W, H * 0.72, [[0, '#4c8a88'], [0.3, '#2e7a9a'], [1, '#1a4a6e']]);
      for (let i = 0; i < W * H / 260; i++) { c.fillStyle = P.r() > 0.5 ? '#58b8da' : '#2a6e9e'; c.fillRect(R(P.r() * W), R(H * 0.3 + P.r() * H * 0.7), 3 + R(P.r() * 6), 1); }
      for (let i = 0; i < n; i++) for (let k = 0; k <= hops; k++) { pad(P, px(k), ly(i) + (k % 2 ? 1 : -1), hopL * 0.4, k === hops ? T.leafLime : (k + i) % 3 ? T.leafMid : T.leafB); }
      for (let i = 0; i < n; i++) lotus(P, W * 0.93 + hopL * 0.42, ly(i), Math.min(7, lane * 0.32));
    }, { dither: 10 });
    const fg = layer(W, H, 15, (P) => { for (let i = 0; i < W / 16; i++) P.frond(P.r() * W, H + 4, 9 + P.r() * 8, -PI / 2 + (P.r() - 0.5) * 1.4, i % 2 ? T.leafB : T.leafLime, { leaf: 3 }); });
    const rs = FROGS.slice(0, n).map((d, i) => ({ d, i, sit: poses('frogS' + i, () => frogSit(d), w, [{}, { '.p-pouch': 'scale(1.35)' }, { '.p-eyes': 'scale(1,.2)' }]), leap: poses('frogL' + i, () => frogLeap(d), w * 1.42, [{}])[0], k: -1, from: 0, h: 1, x: 0, y: 0 }));
    const bits = new Bits(); let won = false;
    return {
      tags: rs.map((r) => ({ name: nameOf(o, FROGS, r.i), half: w * 0.6, at: () => [r.x, r.y - w * 0.34] })),
      draw(c, s) {
        c.drawImage(bg, 0, 0);
        for (let i = 0; i < 9; i++) { const k = (s.t * 0.12 + i * 0.37) % 1, x = (i * 97 + 31) % W, y = H * 0.36 + (i * 53) % (H * 0.6); c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = '#bfeff8'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 1 + k * 9, 0.5 + k * 3, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
        rs.forEach((r) => {
          const want = Math.floor(Rc.pos[r.i](s.p) * hops + 1e-6);
          if (r.k < 0 || want < r.k || want > r.k + 3) { r.k = want; r.h = 1; }
          if (want > r.k && r.h >= 1) { r.from = r.k; r.k++; r.h = 0; }
          if (r.h < 1) { r.h = Math.min(1, r.h + s.dt / 0.45); if (r.h >= 1) bits.add(4, px(r.k), ly(r.i), ['#bfeff8', '#58b8da'], { vx: 30, vy: 20, up: 8, life: 0.5 }); }
          const a = r.h < 1 ? px(r.from) : px(r.k), b = px(r.k); r.x = lerp(a, b, r.h); r.y = ly(r.i) - S(r.h * PI) * w * 0.7;
          let im = r.sit[0]; const idle = (s.t * 0.8 + r.i * 2.3) % 7; if (idle < 0.9) im = r.sit[Math.floor(idle * 6) % 2]; else if (idle > 6.8) im = r.sit[2];
          if (s.done != null && r.i === Rc.win && r.h >= 1) r.y -= Math.abs(S(s.t * 7)) * 5;
          blit(c, r.h < 1 && r.h > 0.08 ? r.leap : im, r.x, r.y);
        });
        const dx = (s.t * 14) % (W + 60) - 30, dy = H * 0.2 + S(s.t * 2.1) * 6; c.fillStyle = '#58b8da'; c.fillRect(R(dx), R(dy), 5, 1); c.fillStyle = '#eafcff'; c.fillRect(R(dx + 2), R(dy - 1 - (R(s.t * 20) % 2) * 2 + 1), 2, 1);
        if (s.done != null && !won && rs[Rc.win].h >= 1) { won = true; const r = rs[Rc.win]; bits.add(46, r.x, r.y - 6, ['#bfeff8', '#58b8da', ...PETALS], { life: 2.2 }); winText(o, FROGS, r.i, s, W / 2, H * 0.45); }
        if (s.done == null) won = false; bits.draw(c, s.dt); c.drawImage(fg, 0, 0);
      }
    };
  }

  /* ---------- bird race: over the treetops to the mango tree ---------- */
  function birdRace(W, H, o) {
    const n = o.count, Rc = race(o.seed, n), top = H * 0.1, lane = (H * 0.8 - top) / n, w = Math.min(lane * 1.75, W * 0.17), TW = Math.ceil(W * 1.5);
    const sky = layer(W, H, 21, (P) => { P.vgrad(0, 0, W, H, [[0, '#4a8cc0'], [0.45, '#a4d2e6'], [0.8, '#fff0c0'], [1, '#f6d9a0']]); P.rgrad(W * 0.8, H * 0.62, H * 0.7, [[0, 'rgba(255,240,170,1)'], [1, 'rgba(255,240,170,0)']]); P.circ(W * 0.8, H * 0.6, H * 0.075, '#fffbe6'); P.ridge(H * 0.76, H * 0.1, '#96a8c4', '#b6c2d6', W, 6); }, { dither: 20 });
    // tiling strips: everything near an edge is drawn on both sides
    const strip = (seed, fn) => layer(TW, H, seed, fn);
    const twice = (f, x, r) => { f(x); if (x < r) f(x + TW); if (x > TW - r) f(x - TW); };
    const clouds = strip(22, (P) => { for (let i = 0; i < 7; i++) { const x = P.r() * TW, y = H * (0.12 + P.r() * 0.45), cw = 16 + P.r() * 22, sd = 100 + i; twice((q) => { P.r = K.rng(sd); P.cloud(q, y, cw); }, x, 40); P.r = K.rng(200 + i); } });
    const trees = (seed, y, r, tone) => strip(seed, (P) => { for (let i = 0; i < TW / (r * 0.6); i++) { const x = i * r * 0.6, yy = y + P.r() * r * 0.8, rr = r * (0.8 + P.r() * 0.6), sd = seed * 50 + i; twice((q) => { P.r = K.rng(sd); P.clump(q, yy, rr, tone, [0.3, -1]); }, x, r * 2.4); P.r = K.rng(seed * 90 + i); } });
    const far = trees(23, H * 0.86, 11, T.leafTeal), near = trees(24, H * 1.0, 15, T.leafB);
    const goal = layer(R(W * 0.16), H, 25, (P, c) => { const gw = W * 0.16; P.trunk(gw * 0.72, H * 0.1, H + 4, 6, 9, T.bark); for (let i = 0; i < n; i++) { const y = top + lane * (i + 0.86); P.branch(gw * 0.72, y - 2, gw * 0.12, y, 3, T.bark, T.leafA); } for (let i = 0; i < 16; i++) P.clump(gw * (0.62 + P.r() * 0.5), P.r() * H * 0.9, 5 + P.r() * 6, T.leafB, [-0.6, -1]); for (let i = 0; i < 9; i++) { const x = gw * (0.5 + P.r() * 0.45), y = H * (0.08 + P.r() * 0.75); P.circ(x, y, 2.6, '#f08a1c'); P.circ(x - 0.8, y - 0.8, 1, '#f6d24a'); } });
    const fl = [1, 0.45, -0.6, -0.15].map((k) => ({ '.p-w': `scale(1,${k})`, '.p-wf': `scale(1,${k * 0.9})`, '.p-tail': `rotate(${k * 4}deg)` }));
    const rs = BIRDS.slice(0, n).map((d, i) => ({ d, i, im: poses('bird' + i, () => flyBird(d), w, fl), x: 0, y: 0 }));
    const bits = new Bits(); let won = false, scroll = 0;
    const roll = (c, im, k) => { const x = -((scroll * k) % TW); c.drawImage(im, R(x), 0); if (x + TW < W) c.drawImage(im, R(x) + TW, 0); };
    const x0 = W * 0.04 + w / 2, x1 = W * 0.875 - w * 0.36;
    return {
      tags: rs.map((r) => ({ name: nameOf(o, BIRDS, r.i), half: w * 0.52, at: () => [r.x, r.y] })),
      draw(c, s) {
        scroll += s.dt * (s.done != null ? 24 * Math.max(0, 1 - s.done * 2) : s.run === false ? 5 : 24);
        c.drawImage(sky, 0, 0); roll(c, clouds, 0.35); roll(c, far, 0.7); roll(c, near, 1.5);
        const g = s.done != null ? 1 : ease(clamp((s.p - 0.9) / 0.1)); if (g > 0) c.drawImage(goal, R(W - goal.width * g), 0);
        rs.forEach((r) => {
          r.x = lerp(x0, x1, Rc.pos[r.i](s.p)); r.y = top + lane * (r.i + 0.5) + S(s.t * 1.7 + r.i * 1.3) * lane * 0.07;
          const f = Math.floor(s.t * 8 + r.i * 1.7) % 4, im = r.im[f]; if (s.done != null && r.i === Rc.win) r.y -= Math.abs(S(s.t * 6)) * 4;
          c.drawImage(im, R(r.x - im.width / 2), R(r.y - im.height * 0.55));
        });
        if (s.done != null && !won) { won = true; const r = rs[Rc.win]; bits.add(44, r.x, r.y, [r.d.c, r.d.w, r.d.tip, '#fff09a'], { g: 35, life: 3 }); winText(o, BIRDS, r.i, s, W / 2, H * 0.45); }
        if (s.done == null) won = false; bits.draw(c, s.dt);
      }
    };
  }

  /* =====================================================================
     HUNTS — something gets closer and closer. s.gentle: a cartoon tumble
     where the prey pops back out, dizzy, instead of the CHOMP.
     ===================================================================== */
  const FUR = { capy: ['#9a6a3e', '#a87646', '#b88a58', '#6a4428'], mouse: ['#a87452', '#ecd8c0', '#d8a088'] }, REDS = ['#c02a36', '#8c1a28'];
  function dizzy(c, x, y, t) { for (let i = 0; i < 4; i++) { const a = t * 4 + i * PI / 2, sx = x + C(a) * 9, sy = y + S(a) * 3; c.fillStyle = i % 2 ? '#fff09a' : '#f6d24a'; c.fillRect(R(sx) - 1, R(sy), 3, 1); c.fillRect(R(sx), R(sy) - 1, 1, 3); } }
  function dust(c, x, y, k, r) { for (let i = 0; i < 12; i++) { const a = i * 0.55 + k * 9, d = r * (0.3 + 0.7 * ((i * 37) % 10) / 10); c.fillStyle = ['#e8dcc0', '#cdbb94', '#f6f1df'][i % 3]; c.beginPath(); c.arc(R(x + C(a) * d), R(y + S(a) * d * 0.6), r * (0.28 + 0.1 * S(k * 20 + i)), 0, 7); c.fill(); } }

  function jaguarHunt(W, H, o) {
    const gy = H * 0.88, jw = Math.min(H * 0.66, W * 0.3), cw = jw * 0.58, cx = W * 0.8;
    const bg = layer(W, H, 31, (P, c) => {
      P.vgrad(0, 0, W, H, [[0, '#f6aa3e'], [0.35, '#fff0b0'], [0.6, '#d9d79a'], [1, '#a2de52']]);
      P.rgrad(W * 0.3, H * 0.36, H * 0.7, [[0, 'rgba(255,250,210,1)'], [1, 'rgba(255,250,210,0)']]); P.circ(W * 0.3, H * 0.34, H * 0.08, '#fffbe6');
      P.ridge(H * 0.5, H * 0.14, '#c09a78', '#dcbc94', W, 8);
      for (let i = 0; i < W / 5; i++) P.clump(P.r() * W, H * (0.5 + P.r() * 0.08), 6 + P.r() * 8, T.leafA, [-0.3, -1]);
      [[0.08, 9], [0.52, 6]].forEach(([f, tw]) => { P.trunk(W * f, -4, H * 0.66, tw, tw * 1.4, T.bark, { moss: false }); }); for (let i = 0; i < W / 9; i++) P.clump(P.r() * W * 0.62, P.r() * H * 0.12, 7 + P.r() * 8, T.leafA, [0.2, 1]);
      P.vgrad(0, H * 0.6, W, H * 0.4, [[0, '#1c6034'], [0.5, '#237438'], [1, '#164c2e']]); P.ell(W * 0.99, H * 0.9, W * 0.17, H * 0.2, 0, '#2a6e9e'); P.ell(W * 0.995, H * 0.9, W * 0.15, H * 0.165, 0, '#58b8da'); P.ell(W * 0.97, H * 0.84, W * 0.07, H * 0.02, 0, '#bfeff8');
      for (let i = 0; i < W * 1.2; i++) { const x = P.r() * W * (0.86), y = H * (0.66 + P.r() * 0.3), h = 3 + P.r() * 7; P.line(x, y, x + (P.r() - 0.5) * 3, y - h, 1, ['#164c2e', '#3a9c3a', '#4cae3a', '#0e2a22'][i % 4]); }
    }, { dither: 14 });
    const grass = layer(W, H, 33, (P) => { for (let i = 0; i < W * 0.8; i++) { const x = P.r() * W * 0.9, h = 4 + P.r() * (i % 9 === 0 ? 20 : 9); P.line(x, H + 2, x + (P.r() - 0.5) * 9, H - h, 1.2, ['#164c2e', '#237438', '#4cae3a', '#0e2a22', '#82d044'][i % 5]); } });
    const st = [[18, -14], [6, 4], [-16, 16], [-4, -6]], list = [];
    st.forEach(([a, b]) => list.push({ '.p-l1': `rotate(${-a}deg)`, '.p-l3': `rotate(${-b}deg)`, '.p-l2': `rotate(${a}deg)`, '.p-l4': `rotate(${b}deg)`, '.p-tail': `rotate(${a * 0.6}deg)`, '.p-head': `translate(0,7) rotate(${2 + b * 0.1}deg)`, '.p-jaw': 'scale(1,.2)' }));
    list.push({ '.p-l1': 'rotate(-62deg)', '.p-l2': 'rotate(-48deg)', '.p-l3': 'rotate(52deg)', '.p-l4': 'rotate(40deg)', '.p-tail': 'rotate(40deg)', '.p-head': 'rotate(-6deg)', '.p-jaw': 'rotate(26deg)' });   // 4 pounce
    list.push({ '.p-tail': 'rotate(-20deg)', '.p-head': 'translate(0,-6)', '.p-jaw': 'scale(1,.2)' });                                                                                     // 5 stand
    list.push({ '.p-tail': 'rotate(10deg)', '.p-head': 'translate(0,-2) rotate(6deg)', '.p-jaw': 'rotate(12deg)' });                                                                      // 6 munch
    const J = poses('jag', catSVG, jw, list), CP = poses('capy', capySVG, cw, [{ '.p-head': 'translate(0,14) rotate(34deg)' }, { '.p-head': 'translate(0,16) rotate(38deg)' }, {}, { '.p-eyes': 'scale(1,.2)' }]);
    const x0 = jw * 0.5, x1 = cx - cw * 0.55 - jw * 0.62, bits = new Bits(); let hit = false;
    return {
      draw(c, s) {
        c.drawImage(bg, 0, 0);
        const near = s.p > 0.86, alert = s.done == null && ((s.t % 11 > 8.6) || near), d = s.done;
        let x = lerp(x0, x1, s.p), jf = Math.floor(x * 0.32) & 3, crouch = alert ? 2 : 0, rot = 0, y = gy + 4;
        for (let i = 0; i < 5; i++) { c.fillStyle = '#eafcff'; c.fillRect(R(W * 0.9 + (i * 13 + s.t * 4) % (W * 0.1)), R(H * (0.82 + i * 0.03)), 4, 1); }
        if (d == null) { hit = false; if (s.p < 1) blit(c, CP[alert ? ((s.t * 2) % 3 < 0.3 ? 3 : 2) : Math.floor(s.t * 2.5) % 2], cx, gy + (near ? R(S(s.t * 40) * 0.6) : 0)); }
        else {
          const k = clamp(d / 0.5); x = lerp(x1, cx - jw * (o.gentle ? 0.1 : 0.2), k); y = gy + 4 - S(k * PI) * H * 0.28; rot = (k - 0.5) * 0.7 * (k < 1 ? 1 : 0); jf = k < 1 ? 4 : 5;
          if (k < 1) blit(c, CP[2], cx, gy);
          if (k >= 1 && !hit) { hit = true; s.fx.shake(4); s.fx.sfx(o.gentle ? 'boing' : 'chomp'); if (o.gentle) s.fx.pop('Gotcha!', cx, gy - cw, 'green'); else { s.fx.pop('CHOMP!', cx, gy - cw, 'red'); bits.add(34, cx, gy - 10, FUR.capy, { life: 3, floor: gy + 3 }); bits.add(12, cx, gy - 8, REDS, { life: 2.6, floor: gy + 3 }); } }
          if (o.gentle && k >= 1) {
            const e = d - 0.5; if (e < 1.3) { dust(c, cx, gy - 8, e, H * 0.17); return void c.drawImage(grass, 0, 0); }
            const q = clamp((e - 1.3) / 0.5), hx = cx + cw * 0.32 * q, hy = gy - S(q * PI) * 12; blit(c, CP[2], hx, hy); dizzy(c, hx + cw * 0.3, hy - cw * 0.72, s.t); x = cx - jw * 0.56;
          } else if (k >= 1) jf = d < 3.4 ? (Math.floor(d * 6) % 2 ? 6 : 5) : 5;
        }
        const im = J[jf]; c.save(); c.translate(R(x), R(y + crouch)); if (rot) c.rotate(rot); c.scale(1, crouch ? 0.94 : 1); c.drawImage(im, -Math.floor(im.width / 2), -im.height + 1); c.restore();
        bits.draw(c, s.dt); c.drawImage(grass, R(S(s.t * 0.8) * 0.8), 0);
      }
    };
  }

  /* the emerald tree boa, drawn along a path (the same snake as Shush Snake) */
  const SC = { dark: '#0e4a24', main: '#1c8a3a', light: '#4cc84a', band: '#e6f2c8', mouth: '#8c1a28', inner: '#e0503e', fang: '#f4f4e8', eye: '#e8c83a' };
  function Boa(W, H, k) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
    const spot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 7); c.fill(); };
    return function (out, P, ang, jaw, bulges, angry, t) {
      const n = P.length; c.clearRect(0, 0, W, H);
      const rad = (i) => { let r = i < 7 ? 3.2 : i < 24 ? 3.2 + (i - 7) / 17 * 1.5 : i < n * 0.55 ? 4.7 : 4.7 * Math.max(0.18, 1 - (i - n * 0.55) / (n * 0.45)); for (const b of bulges) r += b.size * Math.exp(-(((i - b.pos) / 6) ** 2)); return r * k; };
      for (let i = n - 1; i >= 0; i--) spot(P[i][0], P[i][1] + 0.8, rad(i), SC.dark);
      for (let i = n - 1; i >= 0; i--) spot(P[i][0], P[i][1] - 0.2, rad(i) * 0.82, SC.main);
      for (let i = n - 1; i >= 0; i--) spot(P[i][0], P[i][1] - rad(i) * 0.42, rad(i) * 0.32, SC.light);
      c.strokeStyle = SC.band; c.lineWidth = Math.max(1, k); for (let i = 12; i < n * 0.9; i += 9) { const r = rad(i); c.beginPath(); c.moveTo(P[i][0], P[i][1] - r * 0.8); c.lineTo(P[i][0] - 1, P[i][1] + r * 0.2); c.stroke(); }
      const [hx, hy] = P[0], j = jaw; c.save(); c.translate(hx, hy); c.rotate(ang); c.scale(k, k);
      if (j > 0.05) { c.fillStyle = SC.mouth; c.beginPath(); c.moveTo(-3, 0); c.lineTo(10, -j * 7); c.lineTo(10, j * 8); c.fill(); c.fillStyle = SC.inner; c.beginPath(); c.moveTo(-1, 0); c.lineTo(8, -j * 4); c.lineTo(8, j * 5); c.fill(); }
      c.save(); c.translate(-4, 0.5); c.rotate(j * 0.8); c.fillStyle = SC.dark; c.beginPath(); c.ellipse(6, 1.4, 7, 2.3, 0, 0, 7); c.fill(); c.restore();
      c.save(); c.translate(-4, -0.5); c.rotate(-j * 0.6); c.fillStyle = SC.main; c.beginPath(); c.ellipse(6.5, -1.2, 8.5, 3.7, 0, 0, 7); c.fill(); c.fillStyle = SC.light; c.beginPath(); c.ellipse(5.5, -2.8, 5, 1.2, 0, 0, 7); c.fill();
      if (j > 0.2) { c.fillStyle = SC.fang; c.beginPath(); c.moveTo(11.5, 1.6); c.lineTo(13.4, 1.6); c.lineTo(12.4, 4.4); c.fill(); }
      c.fillStyle = angry ? '#f0803a' : SC.eye; c.beginPath(); c.arc(6, -2.2, 1.7, 0, 7); c.fill(); c.fillStyle = '#0a0a0a'; c.fillRect(5.6, -3.6, 0.9, 2.8); c.restore(); c.restore();
      const id = c.getImageData(0, 0, W, H), d = id.data, solid = new Uint8Array(W * H);
      for (let p = 0, i = 3; p < solid.length; p++, i += 4) { if (d[i] >= 110) { solid[p] = 1; d[i] = 255; } else d[i] = 0; }
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (!solid[p] && (solid[p - 1] || solid[p + 1] || solid[p - W] || solid[p + W])) { const i = p * 4; d[i] = 7; d[i + 1] = 14; d[i + 2] = 22; d[i + 3] = 255; } }
      c.putImageData(id, 0, 0); out.drawImage(cv, 0, 0);
      if (j < 0.1 && (t % 1.6) < 0.3) { const f = 5 * k * (1 + S(t * 40) * 0.4), mx = hx + C(ang) * 9 * k, my = hy + S(ang) * 9 * k, tx = mx + C(ang) * f, ty = my + S(ang) * f; out.strokeStyle = '#e04a4a'; out.lineWidth = 1; out.beginPath(); out.moveTo(mx, my); out.lineTo(tx, ty); out.lineTo(tx + 2, ty - 1.5); out.moveTo(tx, ty); out.lineTo(tx + 2, ty + 1.5); out.stroke(); }
    };
  }
  function snakeHunt(W, H, o) {
    const k = clamp(H / 95, 1, 2), by = (x) => H * 0.66 + S(x / W * 3.1 + 0.3) * H * 0.05, mw = 17 * k, mx = W * 0.82;
    const bg = layer(W, H, 41, (P, c) => {
      P.vgrad(0, 0, W, H, [[0, '#0b1622'], [0.6, '#13293a'], [1, '#0e2a22']]);
      for (let i = 0; i < W * H / 420; i++) { c.fillStyle = P.r() > 0.8 ? '#fff09a' : '#96a8c4'; c.fillRect(R(P.r() * W), R(P.r() * H * 0.5), 1, 1); }
      const X = W * 0.7, Y = H * 0.24, r = H * 0.12; P.rgrad(X, Y, r * 4.5, [[0, 'rgba(198,228,236,.7)'], [1, 'rgba(198,228,236,0)']]); P.circ(X, Y, r, '#e8f0f4'); P.circ(X - r * 0.35, Y + r * 0.2, r * 0.28, '#b6c2d6'); P.circ(X + r * 0.3, Y - r * 0.3, r * 0.18, '#cad8e4');
      for (let i = 0; i < W / 6; i++) P.clump(P.r() * W, H * (0.86 + P.r() * 0.2), 9 + P.r() * 10, T.leafDeep, [0.2, -1]);
      for (let i = 0; i < W / 10; i++) P.clump(P.r() * W, P.r() * H * 0.08, 8 + P.r() * 9, T.leafDeep, [0.2, 1]);
      [0.22, 0.58].forEach((f) => P.trunk(W * f, -4, H + 4, 6, 8, ['#070e16', '#0f1f2e', '#1a2c3a', '#25404e', '#3a5a66'], { moss: false }));
    }, { dither: 14 });
    const br = layer(W, H, 43, (P, c) => {
      P.trunk(W * 1.0, -4, H + 4, 26, 32, T.bark);
      const th = 7 * k; for (let x = -4; x < W; x += 2) { P.circ(x, by(x) + th * 0.62, th * 0.62, T.bark[0]); } for (let x = -4; x < W; x += 2) P.circ(x, by(x) + th * 0.5, th * 0.5, T.bark[1]); for (let x = -4; x < W; x += 3) { P.circ(x, by(x) + th * 0.3, th * 0.22, T.bark[2]); if (P.r() > 0.5) { c.fillStyle = T.bark[3]; c.fillRect(x, R(by(x)) + 1, 2, 1); } }
      for (let i = 0; i < W / 12; i++) { const x = P.r() * W; if (Math.abs(x - mx) > mw) P.clump(x, by(x) + th * 0.9, 2 + P.r() * 3, T.leafMid, [0, -1]); }
      for (let i = 0; i < W / 40; i++) { const x = P.r() * W * 0.75; P.liana([[x, by(x) + th], [x + 3, by(x) + 14], [x - 2, by(x) + 20], [x, H * (0.84 + P.r() * 0.14)]], 1.2, T.leafA, { leaves: 3 }); }
      for (let i = 0; i < 9; i++) P.clump(W * (0.93 + P.r() * 0.1), H * P.r() * 0.6, 5 + P.r() * 6, T.leafA, [-0.6, -1]);
    });
    const M = poses('mouse', mouseSVG, mw, [{}, { '.p-head': 'rotate(8deg)' }, { '.p-head': 'rotate(-14deg)' }, { '.p-eyes': 'scale(1,.2)' }]);
    const boa = Boa(W, H, k * 0.92), L = R(Math.min(W * 0.62, 150 * k) / 0.95), x0 = W * 0.07, x1 = mx - mw * 0.5 - 15 * k, bits = new Bits(); let hit = false, hitD = 0;
    return {
      draw(c, s) {
        c.drawImage(bg, 0, 0); c.drawImage(br, 0, 0);
        for (let i = 0; i < 9; i++) { const a = s.t * 0.3 + i * 2.1; if ((a * 1.3) % 2 < 1.2) { const fx = (i * 71 + S(a) * 14 + 20) % W, fy = H * (0.3 + 0.5 * ((i * 37) % 10) / 10) + C(a * 1.4) * 6; c.fillStyle = 'rgba(214,255,90,.25)'; c.fillRect(R(fx) - 1, R(fy) - 1, 3, 3); dot(c, fx, fy, 1, '#e6ff7a'); } }
        const d = s.done, near = s.p > 0.86; let hx = lerp(x0, x1, s.p), lift = near ? ease((s.p - 0.86) / 0.14) * 9 * k : 0, jaw = 0, bul = [], ang = 0;
        const my = by(mx) + 1;
        if (d != null) {
          lift = 9 * k; jaw = clamp(d / 0.6); if (d > 0.75) { const q = clamp((d - 0.75) / 0.13); hx = lerp(x1, mx - 5 * k, q); lift = lerp(9, 5, q) * k; ang = 0.2 * q; if (q >= 1) { if (!hit) { hit = true; hitD = d; s.fx.shake(4); s.fx.sfx(o.gentle ? 'boing' : 'chomp'); if (o.gentle) s.fx.pop('BOOP!', mx, my - mw * 1.6, 'green'); else { s.fx.pop('GULP!', mx, my - mw * 1.6, 'red'); bits.add(26, mx, my - 6, FUR.mouse, { life: 2.6 }); bits.add(8, mx, my - 6, REDS, { life: 2 }); } } const e = d - hitD; jaw = clamp(1 - e * 3); hx = lerp(mx - 5 * k, x1 - 4 * k, ease(clamp((e - 0.5) / 1.2))); if (!o.gentle) bul = [{ pos: 6 + e * 26, size: 3.6 }]; } }
        } else hit = false;
        // the prey
        if (!hit) { const f = near ? (Math.floor(s.t * 3) % 5 ? 2 : 3) : Math.floor(s.t * 6) % 4 < 2 ? 0 : 1; blit(c, M[f], mx + (near ? R(S(s.t * 45) * 0.7) : 0), my); }
        else if (o.gentle) { const e = d - hitD; if (e < 1) dust(c, mx, my - 6, e, 10 * k); else { const q = clamp((e - 1) / 0.45), yy = my - S(q * PI) * 14; blit(c, M[2], mx + 4, yy); dizzy(c, mx + 6, yy - mw * 0.85, s.t); } }
        const P = []; for (let i = 0; i < L; i++) { const x = hx - i * 0.95, up = lift * Math.exp(-((i / (17 * k)) ** 2)), am = 2.1 * k * clamp(i / 14) * (1 - 0.3 * i / L); P.push([x, by(x) - 3.4 * k + S(x * 0.17 / k) * am - up]); }
        boa(c, P, ang, jaw, bul, d != null || near, s.t); bits.draw(c, s.dt);
      }
    };
  }

  /* =====================================================================
     RAIN — a drip a second from a leaf fills a rock pool; a tree frog in a
     leaf boat floats up with the water. Full pool = time's up, flowers open.
     ===================================================================== */
  function rainPool(W, H, o) {
    const cx = W * 0.5, rimY = H * 0.54, dep = H * 0.38, half = Math.min(W * 0.3, H * 0.62), tipX = cx - half * 0.1, tipY = H * 0.27;
    const wide = (y) => half * (0.42 + 0.58 * Math.pow(clamp(1 - (y - rimY) / dep), 0.6));          // half-width of the hollow at height y
    const bg = layer(W, H, 51, (P) => {
      P.vgrad(0, 0, W, H, [[0, '#25505e'], [0.5, '#1c4a40'], [1, '#0e2a22']]);
      for (let i = 0; i < W / 4; i++) P.clump(P.r() * W, P.r() * H, 10 + P.r() * 12, i % 2 ? T.leafDeep : ['#0b1622', '#12333a', '#1c4a4a', '#2e606a', '#4c8a88'], [0, -1]);
      [0.1, 0.9].forEach((f) => P.trunk(W * f, -4, H + 4, 8, 12, T.barkCool));
    }, { haze: 0.28, hazeColor: '#6a98a0', dither: 12 });
    const rock = layer(W, H, 53, (P, c) => {
      c.fillStyle = '#5e3826'; c.beginPath(); c.moveTo(-2, H + 2); c.lineTo(-2, rimY + 10); for (let x = 0; x < cx - half; x += 6) c.lineTo(x, rimY + 8 - 8 * (x / (cx - half)) + S(x * 0.4) * 1.5); c.lineTo(cx - half, rimY);
      for (let y = rimY; y <= rimY + dep; y += 2) c.lineTo(cx - wide(y) + S(y * 0.7) * 1.3, y); for (let y = rimY + dep; y >= rimY; y -= 2) c.lineTo(cx + wide(y) + S(y * 0.9) * 1.3, y);
      for (let x = cx + half; x < W + 6; x += 6) c.lineTo(x, rimY + 8 * ((x - cx - half) / (W - cx - half)) + S(x * 0.4) * 1.5); c.lineTo(W + 2, H + 2); c.fill();
      c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < W * 0.9; i++) { const x = P.r() * W, y = rimY + P.r() * (H - rimY); c.fillStyle = ['#46281c', '#301c14', '#764a32', '#8e5e40'][i % 4]; c.fillRect(R(x), R(y), 3 + R(P.r() * 7), 1); }
      c.fillStyle = 'rgba(20,28,36,.4)'; c.fillRect(0, rimY + dep + 4, W, H); c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < W / 5; i++) { const x = P.r() * W; if (Math.abs(x - cx) > half + 2) P.clump(x, rimY + 5 + P.r() * 5, 4 + P.r() * 4, i % 3 ? T.leafMid : T.leafB, [0, -1]); }
      for (let i = 0; i < W / 9; i++) { const x = P.r() * W, y = rimY + 16 + P.r() * (H - rimY - 16); if (Math.abs(x - cx) > wide(clamp(y, rimY, rimY + dep)) + 8) P.clump(x, y, 2 + P.r() * 3, T.leafA, [0, -1]); }
      for (let i = 0; i < 8; i++) { const x = i % 2 ? P.r() * W * 0.16 : W - P.r() * W * 0.16; P.frond(x, rimY + 8, 14 + P.r() * 10, -PI / 2 + (P.r() - 0.5) * 1.8, T.leafB, { leaf: 4 }); }
    });
    const leaf = layer(W, H, 55, (P, c) => {
      P.branch(-4, H * 0.02, W * 0.3, H * 0.05, 5, T.bark, T.leafA);
      // one broad, glossy leaf bending down to a point
      const sx = tipX - half * 0.95, sy = H * 0.05, t = T.leafB; P.line(W * 0.12, H * 0.04, sx + 2, sy + 1, 2, t[2]);
      const shape = (g) => { c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + half * 0.35, sy - H * 0.1 - g, tipX - half * 0.05, sy - H * 0.02 - g, tipX, tipY); c.bezierCurveTo(tipX - half * 0.3, tipY - H * 0.03 + g, sx + half * 0.15, sy + H * 0.17 + g, sx, sy); c.fill(); };
      c.fillStyle = t[0]; shape(2); c.fillStyle = t[2]; shape(0); c.save(); c.clip(); c.fillStyle = t[3]; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + half * 0.5, sy - H * 0.01, tipX, tipY); c.lineTo(tipX, 0); c.lineTo(sx, 0); c.fill(); c.restore();
      c.strokeStyle = t[4]; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + half * 0.5, sy - H * 0.01, tipX, tipY); c.stroke();
      for (let i = 1; i < 6; i++) { const u = i / 6, x = lerp(sx, tipX, u), y = lerp(sy, tipY, u * u) - H * 0.005; P.line(x, y, x + 5, y - 6 * (1 - u) - 1, 0.8, t[1]); }
      for (let i = 0; i < 9; i++) P.clump(P.r() * W, -2, 7 + P.r() * 6, T.leafA, [0, 1]);
      for (let i = 0; i < 4; i++) P.heart(W * (0.74 + i * 0.075), H * (0.06 + (i % 2) * 0.05), 15, 2.8 + i * 0.2, T.leafMid);
    });
    const F = poses('rainfrog', () => frogSit(FROGS[0]), Math.max(12, H * 0.11), [{}, { '.p-pouch': 'scale(1.35)' }, { '.p-eyes': 'scale(1,.2)' }]);
    const rain = Array.from({ length: R(W * 0.3) }, (_, i) => [K.hash('r' + i) % W, K.hash('q' + i) % H, 50 + K.hash('v' + i) % 50]), blooms = Array.from({ length: 9 }, (_, i) => [(i < 5 ? cx - half - 6 - i * W * 0.045 : cx + half + 6 + (i - 5) * W * 0.05), PETALS[i % 5]]).filter(([x]) => x > 2 && x < W - 2);
    const bits = new Bits(); let lastBeat = -1, bloomed = false;
    return {
      draw(c, s) {
        c.drawImage(bg, 0, 0); c.fillStyle = 'rgba(190,226,236,.35)'; rain.forEach(([x, y, v]) => { const yy = (y + s.t * v) % (H + 6) - 6; c.fillRect(x, R(yy), 1, 3); });
        const full = s.done != null ? 1 : s.p, wy = rimY + dep * 0.96 - (dep * 0.94) * full + S(s.t * 1.6) * 0.5;
        // the hollow behind, then the water, then the rock in front
        c.fillStyle = '#15202a'; for (let y = R(rimY); y < rimY + dep; y++) { const q = wide(y); c.fillRect(R(cx - q), y, R(q * 2), 1); }
        for (let y = R(wy); y < rimY + dep; y++) { const q = wide(y) + 1, u = (y - wy) / dep; c.fillStyle = u < 0.03 ? '#bfeff8' : u < 0.1 ? '#58b8da' : u < 0.45 ? '#2e7eae' : '#1f5a86'; c.fillRect(R(cx - q), y, R(q * 2), 1); }
        for (let i = 0; i < 5; i++) { const y = wy + 6 + i * 7; if (y < rimY + dep - 4) { c.fillStyle = 'rgba(191,239,248,.4)'; c.fillRect(R(cx - half * 0.5 + (i * 31 + s.t * 5) % (half * 0.9)), R(y), 5, 1); } }
        // the frog and its leaf boat
        const fx = cx + half * 0.24 + S(s.t * 0.5) * 3, q = Math.floor(s.t * 0.9) % 6, hop = s.done != null ? Math.abs(S(s.t * 6)) * 6 : 0;
        blit(c, F[q === 0 ? 1 : q === 5 ? 2 : 0], fx, wy + 1 - hop); c.fillStyle = '#1c6034'; c.fillRect(R(fx - 9), R(wy), 18, 2); c.fillStyle = '#82d044'; c.fillRect(R(fx - 8), R(wy) - 1, 16, 1);
        c.drawImage(rock, 0, 0); c.drawImage(leaf, 0, 0);
        // one drip a second
        const live = s.done == null && s.run !== false, b = s.t % 1, beat = Math.floor(s.t);
        if (live) {
          const drop = (x, y, r) => { c.fillStyle = '#070e16'; c.fillRect(R(x - r - 1), R(y - r), r * 2 + 3, r * 2 + 1); c.fillStyle = '#58b8da'; c.fillRect(R(x - r), R(y - r), r * 2 + 1, r * 2 + 1); c.fillRect(R(x), R(y - r - 2), 1, 2); c.fillStyle = '#eafcff'; c.fillRect(R(x - r), R(y - r), 1, 1); };
          if (b < 0.5) drop(tipX, tipY + 1 + b * 3, b < 0.2 ? 0 : 1); else { const f = (b - 0.5) / 0.42, y = tipY + 3 + (wy - tipY) * f * f; if (y < wy) drop(tipX, y, 1); else if (lastBeat !== beat) { lastBeat = beat; bits.add(7, tipX, wy, ['#eafcff', '#8ad8ee'], { vx: 40, vy: 26, up: 14, life: 0.5 }); if (s.fx.tick) s.fx.tick(); } }
          if (b < 0.4) { c.strokeStyle = 'rgba(234,252,255,.8)'; c.beginPath(); c.ellipse(tipX, wy, 2 + b * 22, 0.6 + b * 2, 0, 0, 7); c.stroke(); }
        }
        const g = s.done == null ? 0 : ease(clamp(s.done / 1.2));
        blooms.forEach(([x, col], i) => { const y = rimY + 1 + (i % 2) * 2, r = g * (3 + i % 2); if (r < 0.5) { dot(c, x, y - 3, 2, '#82d044'); return; } for (let k = 0; k < 5; k++) { c.fillStyle = col; c.beginPath(); c.arc(x + C(k * 1.257) * r * 0.8, y - 3 + S(k * 1.257) * r * 0.8, r * 0.7, 0, 7); c.fill(); } dot(c, x - 1, y - 4, 2, '#f6d24a'); });
        if (s.done != null) { c.fillStyle = '#8ad8ee'; [-1, 1].forEach((d) => { for (let k = 0; k < 8 * g; k++) c.fillRect(R(cx + d * (half + k * 1.6)), R(rimY + k * 0.4), 2, 1 + (R(s.t * 8 + k) % 2)); }); if (!bloomed) { bloomed = true; bits.add(50, cx, wy, ['#eafcff', '#8ad8ee', '#58b8da', ...PETALS], { life: 2.4, up: 40 }); s.fx.pop('Splash!', cx, H * 0.4, 'green'); s.fx.sfx('win'); } } else bloomed = false;
        bits.draw(c, s.dt);
      }
    };
  }

  /* =====================================================================
     THE BRANCH CLOCK — a ring of twisted branches. As a clock it has
     branch hands and an ant for the seconds; as a timer its 60 leaves
     drop one by one, and it bursts into flower at the end.
     ===================================================================== */
  const SEASON = {
    leafy: { sky: ['#2e606a', '#1c4a40', '#0e2a22'], leaf: ['#1c6034', '#3a9c3a', '#82d044'], clump: T.leafB, glow: 'rgba(214,246,190,.55)', back: T.leafTeal },
    blossom: { sky: ['#7a5a88', '#4a3a6a', '#2a2448'], leaf: ['#b04a78', '#e080a8', '#f8d0e4'], clump: ['#3a1a3a', '#7a3a5e', '#b85a86', '#e898b8', '#fce4ee'], glow: 'rgba(255,220,236,.55)', back: ['#1e1a38', '#3a3060', '#54467e', '#7a68a0', '#a898c4'] },
    moonlit: { sky: ['#0f1f2e', '#0b1622', '#070e16'], leaf: ['#1e6a78', '#3aa8b8', '#a8f0e8'], clump: ['#070e16', '#12333a', '#1e5058', '#2e8088', '#7ad8d0'], glow: 'rgba(150,220,236,.35)', back: T.leafDeep }
  };
  function branchClock(W, H, o) {
    const Z = SEASON[o.season] || SEASON.leafy, cx = R(W / 2), cy = R(H * 0.5), r = Math.floor(Math.min(H * 0.39, W * 0.36)), at = (a, d) => [cx + S(a) * d, cy - C(a) * d];
    const bg = layer(W, H, 61, (P) => {
      P.vgrad(0, 0, W, H, [[0, Z.sky[0]], [0.6, Z.sky[1]], [1, Z.sky[2]]]);
      for (let i = 0; i < W / 4; i++) { const x = P.r() * W, y = P.r() * H; if (Math.hypot(x - cx, y - cy) > r * 0.9) P.clump(x, y, 9 + P.r() * 11, Z.back, [0, -1]); }
      P.rgrad(cx, cy, r * 1.5, [[0, Z.glow], [0.7, Z.glow], [1, 'rgba(0,0,0,0)']]);
      [0.06, 0.94].forEach((f) => P.trunk(W * f, -4, H + 4, 10, 14, o.season === 'moonlit' ? T.barkCool : T.bark));
    }, { dither: 16, haze: 0.1, hazeColor: '#8ab0b0' });
    const face = layer(W, H, 62, (P) => { P.circ(cx, cy, r * 0.93, '#13293a'); P.circ(cx, cy, r * 0.9, '#0f2430'); });
    const roomy = cx - r > r * 0.62, lx = (cx - r * 1.08) * 0.52, ly = H * 0.3, rx = W - (cx - r * 1.08) * 0.56, ry = H * 0.47;
    const ring = layer(W, H, 63, (P, c) => {
      const B = o.season === 'moonlit' ? T.barkCool : T.bark, th = Math.max(3, r * 0.085);
      if (roomy) { P.branch(-3, ly - 4, cx - r * 0.98, ly + 1, 4.5, B, Z.clump); P.branch(W + 3, ry - 5, cx + r * 1.03, ry + 1, 4.5, B, Z.clump); }
      P.liana([[cx - r * 0.55, -6], [cx - r * 0.6, cy - r * 1.05], [cx - r * 0.5, cy - r * 0.95], [cx - r * 0.42, cy - r * 0.86]], th * 0.6, ['#0b1622', '#2a2018', '#4a3a2a', '#6e5a40', '#9a8460'], { leaves: 4, leafTone: T.leafA });
      P.liana([[cx + r * 0.55, -6], [cx + r * 0.6, cy - r * 1.05], [cx + r * 0.5, cy - r * 0.95], [cx + r * 0.42, cy - r * 0.86]], th * 0.6, ['#0b1622', '#2a2018', '#4a3a2a', '#6e5a40', '#9a8460'], { leaves: 4, leafTone: T.leafA });
      for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 260; i++) for (let k = 0; k < 2; k++) {
        const a = i / 260 * PI * 2, wv = S(a * 9 + k * PI), d = r + wv * th * 0.55, front = C(a * 9 + k * PI) > 0; if (pass === 2 && !front) continue;
        const [x, y] = at(a, d); P.circ(x + (pass ? 0 : 1), y + (pass ? 0 : 1), th * [0.72, 0.58, 0.24][pass], B[[0, k ? 1 : 2, 3][pass]]);
      }
      for (let i = 0; i < 7; i++) { const a = P.r() * PI * 2, [x, y] = at(a, r + th); P.line(x, y, x + S(a) * 7, y - C(a) * 7 - 2, 1.6, B[1]); P.clump(x + S(a) * 8, y - C(a) * 8 - 2, 3.4, Z.clump, [0, -1]); }
      for (let i = 0; i < 12; i++) { const [x, y] = at(i * PI / 6 + 0.12, r + th * 0.4); P.clump(x, y, 2 + P.r() * 2.4, T.leafMid, [0, -1]); }
    });
    const tou = poses('ck-toucan', A.toucan, r * 0.42, [{}, { '.p-head': 'rotate(9deg)' }, { '.p-head': 'rotate(-9deg)' }, { '.p-tail': 'rotate(8deg)' }]), slo = poses('ck-sloth', () => slothSVG(SLOTHS[0]), r * 0.62, [{}, { '.p-head': 'rotate(12deg)' }]);
    const bits = new Bits(); let gone = -1, burst = false;
    const lf = (c, a, d, s, cols) => { const [x, y] = at(a, d), ux = S(a), uy = -C(a); for (let k = 0; k < 6; k++) { const w = [1, 2.4, 3.2, 3, 2, 1][k] * s, px = x + ux * k * s * 1.35, py = y + uy * k * s * 1.35; c.fillStyle = cols[k < 2 ? 0 : 1]; c.fillRect(R(px - w / 2), R(py - w / 2), R(w), R(w)); if (k === 2 || k === 3) { c.fillStyle = cols[2]; c.fillRect(R(px - w / 2), R(py - w / 2), 1, 1); } } };
    const stick = (c, a, len, w, cols, tip) => { const [x, y] = at(a, len), [bx, by] = at(a + PI, r * 0.12); const ln = (dx, ww, col) => { c.strokeStyle = col; c.lineWidth = ww; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx + dx, by + dx); c.lineTo(x + dx, y + dx); c.stroke(); }; ln(0.6, w + 2.4, '#070e16'); ln(0, w, cols[2]); ln(-w * 0.2, Math.max(1, w * 0.35), cols[3]); if (tip) { lf(c, a, len - 1, tip, Z.leaf); const m = at(a, len * 0.6), sd = a + 0.8; c.strokeStyle = cols[2]; c.lineWidth = Math.max(1, w * 0.6); c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(m[0] + S(sd) * w * 2.2, m[1] - C(sd) * w * 2.2); c.stroke(); } };
    const ant = (c, a, t) => { c.save(); const [x, y] = at(a, r * 1.02); c.translate(R(x), R(y)); c.rotate(a); c.fillStyle = '#5a1a10'; c.fillRect(-4, -5, 3, 2); c.fillRect(-1, -5, 2, 2); c.fillRect(1, -6, 3, 3); c.fillStyle = '#2a0a06'; const l = R(t * 10) % 2; [-3, 0, 2].forEach((q, i) => c.fillRect(q + ((i + l) % 2), -3, 1, 2)); c.fillStyle = Z.leaf[2]; c.fillRect(-3, -11, 6, 4); c.fillStyle = Z.leaf[1]; c.fillRect(-2, -7, 3, 1); c.restore(); };
    const bark = o.season === 'moonlit' ? T.barkCool : T.bark;
    return {
      marks: o.mode === 'clock' ? Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i + 1) * PI / 6, r * 0.72); return { text: String(i + 1), x, y }; }) : [],
      size: r / H,
      draw(c, s) {
        c.drawImage(bg, 0, 0); c.drawImage(face, 0, 0); c.drawImage(ring, 0, 0);
        const N = 60, big = Math.max(1, r / 46);
        if (o.mode === 'clock') {
          for (let i = 0; i < N; i++) if (i % 5 === 0) lf(c, i / N * PI * 2, r * 0.84, big, Z.leaf); else { const [x, y] = at(i / N * PI * 2, r * 0.88); dot(c, x, y, 1, Z.leaf[1]); }
          const q = s.clock; stick(c, (q.h % 12 + q.m / 60) * PI / 6, r * 0.42, 4 * big, bark, big * 1.2); stick(c, (q.m + q.s / 60) * PI / 30, r * 0.66, 2.8 * big, bark, big);
          if (o.seconds !== false) ant(c, q.s * PI / 30, s.t);
        } else if (o.mode === 'up') {
          const sec = s.up % 60; for (let i = 0; i < N; i++) { if (i <= sec) lf(c, i / N * PI * 2, r * 0.75, big * 0.95, Z.leaf); else { const [x, y] = at(i / N * PI * 2, r * 0.86); dot(c, x, y, 1, '#4a5a50'); } }
          ant(c, sec * PI / 30, s.run === false ? 0 : s.t);
        } else {
          const left = s.done != null ? 0 : Math.ceil((1 - s.p) * N - 1e-6), n = N - left;      // leaves fall clockwise from the top
          if (gone < 0 || n < gone) gone = n;
          while (gone < n) { const [x, y] = at((gone + 0.5) / N * PI * 2, r * 0.9); if (n - gone < 4) bits.add(1, x, y, [Z.leaf[1], Z.leaf[2]], { g: 22, vx: 24, up: 0, vy: 4, life: 4 }); gone++; }
          for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * PI * 2; if (i >= n) lf(c, a, r * 0.75 + (i === n ? S(s.t * 9) * 0.6 : 0), big * 0.95, Z.leaf); else { const [x, y] = at(a, r * 0.84); dot(c, x, y, 1, '#4a5a50'); } }
          if (s.done != null) { const g = ease(clamp(s.done / 1.2)); for (let i = 0; i < 24; i++) { const [x, y] = at(i / 24 * PI * 2, r * 0.98), rr = g * big * (2 + i % 2), col = PETALS[i % 5]; if (rr > 0.5) { for (let k = 0; k < 5; k++) { c.fillStyle = col; c.beginPath(); c.arc(x + C(k * 1.257) * rr * 0.8, y + S(k * 1.257) * rr * 0.8, rr * 0.7, 0, 7); c.fill(); } dot(c, x - 1, y - 1, 2, col === '#f6d24a' ? '#f0803a' : '#f6d24a'); } } if (!burst) { burst = true; bits.add(60, cx, cy, [...PETALS, ...LEAVES], { g: 40, vx: 150, up: 20, vy: 80, life: 3.4 }); s.fx.sfx('win'); } } else burst = false;
        }
        if (o.mode === 'clock') { c.fillStyle = '#070e16'; c.fillRect(cx - 3 * big, cy - 3 * big, 6 * big, 6 * big); c.fillStyle = Z.leaf[1]; c.fillRect(cx - 2 * big, cy - 2 * big, 4 * big, 4 * big); c.fillStyle = Z.leaf[2]; c.fillRect(cx - 2 * big, cy - 2 * big, 2 * big, 2 * big); }
        const q = Math.floor(s.t * 0.7) % 9, tb = roomy ? [rx, ry - 1] : at(0.5, r * 1.06); blit(c, tou[q === 2 ? 1 : q === 5 ? 2 : q === 7 ? 3 : 0], tb[0], tb[1] + 3 - (s.done != null ? Math.abs(S(s.t * 8)) * 4 : 0));
        if (roomy) { const sb = slo[Math.floor(s.t * 0.3) % 3 ? 0 : 1]; c.save(); c.translate(lx, ly - 1); c.rotate(0.05 + S(s.t * 0.8) * 0.03); c.drawImage(sb, -R(sb.width / 2), -R(sb.height * 0.1)); c.restore(); }
        bits.draw(c, s.dt);
      }
    };
  }

  /* ===================================================================== */
  const LOOKS = {
    branch: { name: 'Branch clock', note: 'Leaves drop as time passes', make: branchClock },
    sloths: { name: 'Sloth race', note: 'Slow and steady along the vines', make: slothRace, race: SLOTHS },
    frogs: { name: 'Frog race', note: 'Lily pad to lily pad', make: frogRace, race: FROGS },
    birds: { name: 'Bird race', note: 'Over the treetops to the mango tree', make: birdRace, race: BIRDS },
    jaguar: { name: 'Jaguar stalk', note: 'It gets there when time runs out', make: jaguarHunt, hunt: true },
    snake: { name: 'Snake creep', note: 'A boa, a branch and a mouse', make: snakeHunt, hunt: true },
    rain: { name: 'Rain pool', note: 'A drip a second fills the pool', make: rainPool },
    numbers: { name: 'Big numbers', note: 'Just the time, nothing moving', make: null }
  };

  /** a stage: one canvas, its name tags (real text) and pop-up words */
  function Stage(host, hooks = {}) {
    const cv = document.createElement('canvas'), over = document.createElement('div'); over.className = 'tags'; cv.setAttribute('aria-hidden', 'true'); over.setAttribute('aria-hidden', 'true'); host.append(cv, over);
    const c = cv.getContext('2d'); let scene = null, key = '', W = 0, H = 0, tags = [], shake = 0, last = 0, id = '', opts = {};
    const pop = (text, x, y, cls) => { const e = document.createElement('b'); e.className = 'pop ' + (cls || ''); e.textContent = text; e.style.left = clamp(x / W * 100, 18, 82) + '%'; e.style.top = clamp(y / H * 100, 14, 86) + '%'; over.appendChild(e); setTimeout(() => e.remove(), 2600); };
    const fx = { pop, shake: (n) => { shake = n; }, sfx: (n) => hooks.sfx && hooks.sfx(n), tick: () => hooks.tick && hooks.tick() };
    function build() {
      const r = host.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return false;
      const px = Math.max(1, r.height / clamp(r.height / 2.6, 96, 190)); W = Math.ceil(r.width / px); H = Math.ceil(r.height / px); if (W > 460) { H = Math.round(H * 460 / W); W = 460; }
      cv.width = W; cv.height = H; c.imageSmoothingEnabled = false; scene = LOOKS[id].make(W, H, opts); over.innerHTML = ''; tags = [];
      (scene.tags || []).forEach((t) => { const e = document.createElement('span'); e.className = 'tag'; e.textContent = t.name; over.appendChild(e); tags.push([t, e]); });
      (scene.marks || []).forEach((m) => { const e = document.createElement('span'); e.className = 'mark' + (m.text % 3 ? '' : ' q'); e.textContent = m.text; e.style.left = m.x / W * 100 + '%'; e.style.top = m.y / H * 100 + '%'; over.appendChild(e); });
      if (scene.size) host.style.setProperty('--mk', (scene.size * r.height * 0.24) + 'px');
      return true;
    }
    return {
      set(look, o) { const k = look + JSON.stringify(o); if (k === key && scene) return; key = k; id = look; opts = Object.assign({ count: 4, seed: 1 }, o); scene = null; over.innerHTML = ''; tags = []; },
      resize() { scene = null; }, get look() { return id; },
      draw(s) {
        if (!id || !LOOKS[id].make) return; if (!scene && !build()) return;
        const now = performance.now(); s.dt = Math.min(0.12, (now - last) / 1000 || 0); last = now; s.t = now / 1000; s.fx = fx;
        c.setTransform(1, 0, 0, 1, 0, 0); if (shake > 0.2) { c.translate(R((Math.random() - 0.5) * shake), R((Math.random() - 0.5) * shake)); shake *= 0.86; }
        scene.draw(c, s);
        for (const [t, e] of tags) { const [x, y] = t.at(), ahead = x < W * 0.4; e.classList.toggle('ahead', ahead); e.style.left = (x + (ahead ? 1 : -1) * (t.half + 2)) / W * 100 + '%'; e.style.top = y / H * 100 + '%'; }
      }
    };
  }
  /** a still of a look, for the pickers */
  function thumb(look, W = 150, H = 88, o = {}) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; const L = LOOKS[look];
    if (L.make) L.make(W, H, Object.assign({ count: 3, seed: 5 }, o)).draw(c, { p: 0.62, t: 3.3, dt: 0, done: null, clock: { h: 10, m: 9, s: 30 }, up: 40, fx: { pop() {}, sfx() {}, shake() {} } });
    return cv;
  }
  global.FocusLooks = { LOOKS, SEASONS: { leafy: 'Leafy', blossom: 'Blossom', moonlit: 'Moonlit' }, Stage, thumb, race, poses, blit, flyBird, BIRDS };
})(window);
