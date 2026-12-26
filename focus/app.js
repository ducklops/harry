/* =========================================================================
   FOCUS — the page itself: pomodoro, timer, stopwatch, clock, Shush Snake,
   custom pomodoros (save, download, import), study time and Focus together.
   No server: everything is on this device, and a shared session is just a
   start time in GMT plus the lengths, packed into the link.
   ========================================================================= */
(function () {
  'use strict';
  const K = JungleKit, FL = FocusLooks, FB = FocusBackdrop, SND = FocusSound, PF = K.Profile, ESC = K.esc;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  K.noDoubleTapZoom(); $$('.yr').forEach((y) => { y.textContent = new Date().getFullYear(); });
  const KEY = 'harry-focus', LOG = 'harry-focus-log', SITE = 'https://harryh.xyz', MIN = 60000;
  const num = (v, a, b, d) => { v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const read = (k) => { try { return JSON.parse(K.store.get(k) || 'null'); } catch (e) { return null; } };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const seedNow = () => Math.floor(Math.random() * 1e6);

  /* ---------- ready-made pomodoros ---------- */
  const BUILT = [
    { id: 'classic', name: 'Classic', icon: 'turtle', f: 25, s: 5, l: 15, r: 4, look: 'branch', brk: 'rain' },
    { id: 'hop', name: 'Quick hop', icon: 'frog', f: 15, s: 3, l: 10, r: 4, look: 'frogs', brk: 'rain' },
    { id: 'steady', name: 'Slow and steady', icon: 'sloth', f: 50, s: 10, l: 30, r: 3, look: 'sloths', brk: 'branch' },
    { id: 'hunt', name: 'On the hunt', icon: 'jaguar', f: 45, s: 10, l: 20, r: 3, look: 'jaguar', brk: 'birds' }
  ];
  const QUICK = [1, 3, 5, 10, 15, 20, 30, 45, 60], SWLOOKS = ['branch', 'rain', 'numbers'], CKLOOKS = ['branch', 'numbers'];
  const DEF = () => ({
    v: 1, tab: 'pomo', cfg: Object.assign({}, BUILT[0]), saved: [], tasks: [],
    pomo: { phase: 'focus', round: 1, dur: 25 * MIN, left: 25 * MIN, endAt: 0, run: false, seed: 1, group: null, sess: null },
    timer: { dur: 5 * MIN, left: 5 * MIN, endAt: 0, run: false, seed: 2, look: 'sloths', sess: null, over: false },
    sw: { acc: 0, from: 0, run: false, laps: [], look: 'branch', sess: null }, clock: { look: 'branch' },
    bg: { id: 'canopy', time: 'live', wx: 'live', plain: 'forest' }, snd: { on: false, vol: 0.7, match: true, mix: Object.assign({}, SND.PRESET.canopy), alarm: 'chime', avol: 0.7, tick: false },
    opt: { gentle: false, racers: 4, names: '', season: 'leafy', autoB: true, autoF: false, notify: false, wake: true, h24: true, secs: true, goal: 120 },
    count: { pomo: true, timer: false, sw: false }
  });

  /* ---------- tidy anything that comes from storage, a file or a link ---------- */
  const lookOk = (x, d) => (FL.LOOKS[x] ? x : d), str = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  function cleanBg(b) { b = b || {}; return { id: ['home', 'canopy', 'floor', 'plain'].includes(b.id) ? b.id : 'canopy', time: ['live', 'dawn', 'day', 'golden', 'dusk', 'night'].includes(b.time) ? b.time : 'live', wx: ['live', 'clear', 'rain', 'storm', 'snow'].includes(b.wx) ? b.wx : 'live', plain: FB.PLAIN[b.plain] ? b.plain : 'forest' }; }
  function cleanMix(m) { const o = {}; ['birds', 'bugs', 'rain', 'river'].forEach((k) => { const v = +(m || {})[k]; o[k] = isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }); return o; }
  function cleanSaved(x) {
    if (!x || typeof x !== 'object') return null;
    const kind = x.kind === 'timer' ? 'timer' : 'pomo', o = { id: /^[a-z0-9]{4,12}$/.test(x.id) ? x.id : uid(), kind, name: str(x.name, 40) || (kind === 'timer' ? 'My timer' : 'My pomodoro'), icon: K.ICON_ANIMALS.includes(x.icon) ? x.icon : 'toucan', look: lookOk(x.look, 'branch') };
    if (kind === 'timer') o.secs = num(x.secs, 1, 359999, 300); else Object.assign(o, { f: num(x.f, 1, 180, 25), s: num(x.s, 1, 60, 5), l: num(x.l, 1, 90, 15), r: num(x.r, 1, 12, 4), brk: lookOk(x.brk, 'rain') });
    if (x.bg) o.bg = cleanBg(x.bg); if (x.mix) o.mix = cleanMix(x.mix);
    if (x.opt && typeof x.opt === 'object') o.opt = { gentle: !!x.opt.gentle, racers: num(x.opt.racers, 2, 6, 4), names: str(x.opt.names, 200), season: FL.SEASONS[x.opt.season] ? x.opt.season : 'leafy', autoB: !!x.opt.autoB, autoF: !!x.opt.autoF };
    return o;
  }
  function loadState() {
    const d = DEF(), s = read(KEY); if (!s || s.v !== 1) return d;
    ['pomo', 'timer', 'sw', 'clock', 'snd', 'opt', 'count'].forEach((k) => Object.assign(d[k], s[k] || {}));
    d.tab = ['pomo', 'timer', 'sw', 'clock'].includes(s.tab) ? s.tab : 'pomo'; d.cfg = Object.assign(d.cfg, s.cfg || {}); d.bg = cleanBg(s.bg); d.snd.mix = cleanMix(d.snd.mix);
    d.saved = (s.saved || []).map(cleanSaved).filter(Boolean).slice(0, 60); d.tasks = (s.tasks || []).slice(0, 60).map((t) => ({ t: str(t.t, 120), d: !!t.d })).filter((t) => t.t);
    d.timer.look = lookOk(d.timer.look, 'sloths'); return d;
  }
  let S = loadState(), P = S.pomo, TM = S.timer, SW = S.sw, svT = 0, skew = 0;
  const save = () => { clearTimeout(svT); svT = 0; K.store.set(KEY, JSON.stringify(S)); }, soon = () => { if (!svT) svT = setTimeout(save, 400); };

  /* =====================================================================
     TIME
     ===================================================================== */
  const now = () => Date.now(), world = () => Date.now() + skew;           // world(): the clock shared sessions run on
  const leftOf = (o) => (o.run ? Math.max(0, o.endAt - now()) : o.left), swNow = () => SW.acc + (SW.run ? now() - SW.from : 0);
  const hms = (ms, up) => { const s = up ? Math.floor(ms / 1000) : Math.ceil(ms / 1000 - 0.001), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), p = (n) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m < 10 && !up ? p(m) : m}:${p(s % 60)}`; };
  const long = (s) => { const m = Math.round(s / 60); return s < 1 ? '0 min' : s < 60 ? `${Math.round(s)} sec` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  const T24 = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  const gmt = (t) => new Date(t).toLocaleTimeString('en-GB', Object.assign({ timeZone: 'UTC' }, T24)), local = (t) => new Date(t).toLocaleTimeString('en-GB', S.opt.h24 ? T24 : { hour: 'numeric', minute: '2-digit', hour12: true });
  const both = (t) => `${gmt(t)} GMT${gmt(t) === new Date(t).toLocaleTimeString('en-GB', T24) ? '' : ` (${local(t)} for you)`}`;
  const NAME = { focus: 'Focus', short: 'Short break', long: 'Long break', wait: 'Starting soon' };

  /* =====================================================================
     STUDY TIME — each session remembers its own seconds, so it can be added
     to or taken out of the total at any point, even after it's finished.
     ===================================================================== */
  const newSess = (kind) => ({ k: kind, secs: {}, n: 0, counted: !!S.count[kind], log: {}, logN: 0, lt: now(), closed: false });
  const total = (s) => (s ? Object.values(s.secs).reduce((a, b) => a + b, 0) : 0);
  function logSync(s) {
    if (!s) return; const k = { pomo: 'p', timer: 't', sw: 'w' }[s.k], L = read(LOG) || {}; L.days = L.days || {}; if (!/^[a-z0-9]{4}$/.test(L.dev || '')) L.dev = Math.random().toString(36).slice(2, 6).padEnd(4, '0');
    let ch = false; const cell = (iso) => (L.days[iso] = L.days[iso] || { p: 0, t: 0, w: 0, n: 0, r: 0 });
    new Set(Object.keys(s.secs).concat(Object.keys(s.log))).forEach((iso) => { const want = s.counted ? Math.floor(s.secs[iso] || 0) : 0, d = want - (s.log[iso] || 0); if (d) { const c = cell(iso); c[k] = Math.max(0, c[k] + d); c.r++; s.log[iso] = want; ch = true; } });
    const wn = s.counted ? s.n : 0; if (wn !== s.logN && Object.keys(s.secs).length) { const c = cell(Object.keys(s.secs).sort().pop()); c.n = Math.max(0, c.n + wn - s.logN); c.r++; s.logN = wn; ch = true; }
    if (ch) K.store.set(LOG, JSON.stringify(L));
  }
  function accrue(o, kind, upto) {
    const s = o.sess; if (!s || s.closed) return; const t = Math.min(now(), upto || Infinity), d = Math.max(0, t - s.lt); s.lt = Math.max(s.lt, t); if (!d) return;
    if (kind !== 'pomo' && P.run && P.phase === 'focus' && P.sess && P.sess.counted && s.counted) return;       // never count the same minutes twice
    const iso = PF.today(); s.secs[iso] = (s.secs[iso] || 0) + d / 1000;
  }
  function studyDays() {
    const p = PF.get(), out = p ? PF.studyDays(p) : {}, L = read(LOG);
    if (!p && L) Object.keys(L.days || {}).forEach((iso) => { const c = L.days[iso], s = c.p + c.t + c.w; if (s) out[iso] = { s }; }); return out;
  }

  /* =====================================================================
     POMODORO
     ===================================================================== */
  const durOf = (ph) => ({ focus: S.cfg.f, short: S.cfg.s, long: S.cfg.l }[ph] || 25) * MIN;
  const inSync = () => !!(P.group && P.group.sync);
  function toPhase(ph, round, run, from) { P.phase = ph; P.round = round; P.dur = P.left = durOf(ph); P.seed = seedNow(); P.run = false; if (run) runPomo(from); }
  function runPomo(from) {
    const t = from || now(); if (P.phase === 'focus' && (!P.sess || P.sess.closed)) P.sess = newSess('pomo'); if (P.sess) P.sess.lt = t;
    P.endAt = t + P.left; P.run = true; others('pomo');
  }
  function pausePomo() { if (P.phase === 'focus') accrue(P, 'pomo', P.endAt); P.left = leftOf(P); P.run = false; logSync(P.sess); }
  function others(me) { [['timer', TM, () => { accrue(TM, 'timer', TM.endAt); TM.left = leftOf(TM); TM.run = false; logSync(TM.sess); }, 'timer'], ['sw', SW, () => { accrue(SW, 'sw'); SW.acc = swNow(); SW.run = false; logSync(SW.sess); }, 'stopwatch'], ['pomo', P, pausePomo, 'pomodoro']].forEach(([k, o, stop, nm]) => { if (k !== me && o.run && !(k === 'pomo' && inSync())) { stop(); toast(`Your ${nm} is paused.`); } }); }

  /** a round or a break has run out */
  function phaseOver() {
    const was = P.phase, end = P.endAt; let set = false;
    if (was === 'focus') { accrue(P, 'pomo', end); if (P.sess) { P.sess.n++; logSync(P.sess); } }
    finale(was === 'focus' ? S.cfg.look : S.cfg.brk, was);
    const late = now() - end > 5000;                           // the page was closed or asleep: don't run on through the breaks
    if (was === 'focus') { set = P.round >= S.cfg.r; const ph = set ? 'long' : 'short'; toPhase(ph, P.round, S.opt.autoB && !late, now()); }
    else { const fresh = was === 'long'; toPhase('focus', fresh ? 1 : P.round + 1, S.opt.autoF && !late && !fresh, now()); }
    alarmFor(was, P.phase);
    if (set) { const s = P.sess; s.closed = true; celebrate({ sess: s, title: 'Yay, you did it!', line: `${S.cfg.r} rounds of ${S.cfg.f} minutes, all done.`, set: true }); }
    render(); save();
  }
  function alarmFor(was, next) {
    SND.alarm(S.snd.alarm, was === 'focus' ? 2 : 1); const t = was === 'focus' ? (next === 'long' ? 'That\'s the whole set. Time for a long break.' : 'Round done. Time for a short break.') : 'Break\'s over. Ready to focus?'; say(t); notify(t);
  }

  /* =====================================================================
     FOCUS TOGETHER — everyone works out the same schedule from the link
     ===================================================================== */
  const plan = (g) => { const out = []; let t = g.start; for (let i = 1; i <= g.r; i++) { out.push({ k: 'focus', i, a: t, b: t += g.f * MIN }); if (i < g.r) out.push({ k: 'short', i, a: t, b: t += g.s * MIN }); } if (g.l) out.push({ k: 'long', i: g.r, a: t, b: t += g.l * MIN }); return out; };
  const stamp = (t) => new Date(t).toISOString().replace(/[-:]/g, '').slice(0, 13) + 'Z';
  const linkOf = (g) => `${SITE}/focus/#g=${stamp(g.start)}&f=${g.f}&s=${g.s}&l=${g.l}&r=${g.r}&k=${g.look}&b=${g.brk}${g.name ? '&n=' + encodeURIComponent(g.name) : ''}`;
  function parseGroup(hash) {
    const q = new URLSearchParams(hash.replace(/^#/, '')), m = (q.get('g') || '').match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)Z$/); if (!m) return null;
    const start = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); if (!isFinite(start)) return null;
    return { start, f: num(q.get('f'), 1, 180, 25), s: num(q.get('s'), 1, 60, 5), l: q.has('l') ? num(q.get('l'), 0, 90, 0) : 0, r: num(q.get('r'), 1, 12, 4), look: lookOk(q.get('k'), 'branch'), brk: lookOk(q.get('b'), 'rain'), name: str(q.get('n'), 40) };
  }
  function joinGroup(g) {
    if (P.run && !P.group) pausePomo(); if (P.sess) { logSync(P.sess); P.sess = null; }
    Object.assign(S.cfg, { id: 'group', name: g.name || 'Together', f: g.f, s: g.s, l: g.l || 15, r: g.r, look: g.look, brk: g.brk }); P.group = Object.assign({ sync: true, at: -1, made: world() }, g); P.phase = 'wait'; P.run = false; others('pomo'); S.tab = 'pomo';
    groupSync(true); checkClock(); SND.wake(); render(); save();
  }
  /** puts this device wherever the group is right now */
  function groupSync(quiet) {
    const g = P.group, t = world(), A = plan(g), end = A[A.length - 1].b;
    if (t < g.start) { P.phase = 'wait'; P.round = 1; P.dur = Math.max(1000, g.start - Math.min(g.made, t)); P.endAt = g.start - skew; P.run = true; g.at = -1; return; }
    const lastFocus = A.filter((x) => x.k === 'focus').pop();
    const at = A.findIndex((x) => t >= x.a && t < x.b), before = g.at;
    if (at === before && P.run) { P.endAt = A[at].b - skew; return; }
    const prev = before >= 0 ? A[before] : null;
    if (prev && prev.k === 'focus' && !quiet) { accrue(P, 'pomo', prev.b - skew); if (P.sess) { P.sess.n++; logSync(P.sess); } }
    if (!quiet && prev) finale(prev.k === 'focus' ? S.cfg.look : S.cfg.brk, prev.k);
    if (at >= 0) {
      const x = A[at]; g.at = at; P.phase = x.k; P.round = x.i; P.dur = x.b - x.a; P.endAt = x.b - skew; P.left = x.b - t; P.run = true; P.seed = Math.floor(x.a / MIN) % 1e6;
      if (x.k === 'focus' && (!P.sess || P.sess.closed)) P.sess = newSess('pomo'); if (P.sess) P.sess.lt = now();
      if (!quiet) { if (prev) alarmFor(prev.k, x.k); else { SND.alarm(S.snd.alarm, 1); say('Everyone\'s off. Time to focus.'); notify('Everyone\'s off. Time to focus.'); } }
    }
    if (prev === lastFocus && !quiet && P.sess && !P.sess.closed) { P.sess.closed = true; celebrate({ sess: P.sess, title: 'Yay, you all did it!', line: `${g.r} rounds of ${g.f} minutes, together.`, set: at >= 0, group: true }); if (at < 0) SND.alarm(S.snd.alarm, 2); }
    if (t >= end) { P.group = null; if (quiet) toast('That session has finished.'); toPhase('focus', 1, false); }
    render(); save();
  }
  function leaveGroup() { if (P.run) pausePomo(); const s = P.sess; P.group = null; toPhase('focus', 1, false); if (S.cfg.id === 'group') S.cfg = Object.assign({}, BUILT[0]); toPhase('focus', 1, false); if (s && total(s) >= 60 && !s.closed) { s.closed = true; celebrate({ sess: s, title: 'Nice work!', line: 'You\'ve left the group session.' }); } try { history.replaceState(null, '', location.pathname); } catch (e) { /* fine */ } render(); save(); }
  /** a device clock that's wrong would be out of step, so compare it with the web server's */
  async function checkClock() {
    try { const a = now(), r = await fetch('../robots.txt?t=' + a, { method: 'HEAD', cache: 'no-store' }), b = now(), d = Date.parse(r.headers.get('date') || ''); if (!isFinite(d)) return; const off = d + (+r.headers.get('age') || 0) * 1000 + 500 - (a + b) / 2; skew = Math.abs(off) > 2500 && b - a < 4000 ? Math.round(off) : 0; if (inSync()) { groupSync(P.phase === 'wait'); renderGroup(); } } catch (e) { /* offline: trust the device */ }
  }

  /* =====================================================================
     TIMER and STOPWATCH
     ===================================================================== */
  function runTimer() { if (TM.over || TM.left <= 0) { TM.left = TM.dur; TM.over = false; TM.seed = seedNow(); } if (!TM.sess || TM.sess.closed) TM.sess = newSess('timer'); TM.sess.lt = now(); TM.endAt = now() + TM.left; TM.run = true; others('timer'); }
  function timerOver() {
    accrue(TM, 'timer', TM.endAt); TM.run = false; TM.left = 0; TM.over = true; TM.sess.n++; TM.sess.closed = true; logSync(TM.sess); finale(TM.look, 'timer'); SND.alarm(S.snd.alarm, 2); say('Time\'s up.'); notify('Time\'s up.');
    celebrate({ sess: TM.sess, title: TM.sess.counted ? 'Yay, you did it!' : 'Time\'s up!', line: `${long(TM.dur / 1000)} on the timer.`, timer: true }); render(); save();
  }
  function setTimer(ms) { if (TM.sess) logSync(TM.sess); TM.run = false; TM.over = false; TM.dur = TM.left = Math.max(1000, Math.min(359999000, ms)); TM.seed = seedNow(); render(); save(); }
  function lap() { const t = swNow(); SW.laps.push(t); if (SW.laps.length > 200) SW.laps.shift(); SND.sfx('lap'); renderBelow(); soon(); }

  /* ---------- the finish of a scene plays for a few seconds before moving on ---------- */
  let FIN = null; const FINLEN = 3800;
  function finale(look, what) { FIN = { look, what, at: performance.now(), seed: what === 'timer' ? TM.seed : P.seed }; }

  /* =====================================================================
     DRAWING
     ===================================================================== */
  const stage = FL.Stage($('#stage'), { sfx: (n) => SND.sfx(n), tick: () => { if (S.snd.tick) SND.sfx('drip'); } });
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const optsFor = (look, seed) => { const L = FL.LOOKS[look], o = { season: S.opt.season }; if (L.race) { o.count = P.group && S.tab === 'pomo' ? 4 : S.opt.racers; o.seed = seed;   /* groups all watch the same four-way race */
    const n = S.opt.names.split(/[,\n]/).map((x) => str(x, 14)).filter(Boolean); if (n.length) o.names = n; } if (L.hunt) o.gentle = S.opt.gentle; return o; };
  const lookNow = () => (S.tab === 'pomo' ? (P.phase === 'wait' ? 'branch' : P.phase === 'focus' ? S.cfg.look : S.cfg.brk) : S.tab === 'timer' ? TM.look : S.tab === 'sw' ? SW.look : S.clock.look);
  let dig = '';
  function digits(el, text, sub) { const k = text + '|' + (sub || ''); if (el._k === k) return; el._k = k; el.innerHTML = [...text].map((c) => `<i${c === ':' ? ' class="c"' : ''}>${c}</i>`).join('') + (sub ? [...sub].map((c) => `<i class="s${/\d/.test(c) ? '' : ' c'}">${c}</i>`).join('') : ''); el.classList.toggle('long', text.length > 5); }
  function paint() {
    if (document.hidden || S.tab === 'shush') return;
    let look = lookNow(), seed = S.tab === 'timer' ? TM.seed : P.seed, s = { run: true, done: null };
    const fin = FIN && performance.now() - FIN.at < FINLEN && (FIN.what === 'timer') === (S.tab === 'timer') && (S.tab === 'pomo' || S.tab === 'timer') ? FIN : null;
    if (fin) { look = fin.look; seed = fin.seed; s.p = 1; s.done = (performance.now() - fin.at) / 1000; }
    else if (S.tab === 'pomo') { s.p = 1 - leftOf(P) / P.dur; s.run = P.run; } else if (S.tab === 'timer') { s.p = 1 - leftOf(TM) / TM.dur; s.run = TM.run; if (TM.over) s.done = 60; }
    else if (S.tab === 'sw') { s.up = swNow() / 1000; s.p = s.up % 60 / 60; s.run = SW.run; }
    const d = new Date(); s.clock = { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    const f = $('#frame'), ring = look === 'branch' && S.tab !== 'clock'; f.classList.toggle('ring', ring); f.classList.toggle('plain', look === 'numbers'); f.classList.toggle('clock', S.tab === 'clock');
    if (look !== 'numbers') { const o = optsFor(look, seed); if (look === 'branch') { if (S.tab === 'clock') { o.mode = 'clock'; o.seconds = S.opt.secs; } else if (S.tab === 'sw') o.mode = 'up'; } stage.set(look, o); stage.draw(s); }
  }
  function tickText() {
    let t = '', sub = '', under = '';
    if (S.tab === 'pomo') { t = hms(leftOf(P)); under = P.run ? `${P.phase === 'wait' ? 'Starts' : 'Ends'} at ${local(P.endAt)}` : leftOf(P) < P.dur ? 'Paused' : 'Ready'; }
    else if (S.tab === 'timer') { t = hms(leftOf(TM)); under = TM.run ? `Ends at ${local(TM.endAt)}` : TM.over ? 'Time\'s up' : TM.left < TM.dur ? 'Paused' : 'Ready'; }
    else if (S.tab === 'sw') { const e = swNow(); t = hms(e, true); sub = '.' + String(Math.floor(e % 1000 / 10)).padStart(2, '0'); under = SW.run ? (SW.laps.length ? `Lap ${SW.laps.length + 1}: ${hms(e - SW.laps[SW.laps.length - 1], true)}` : 'Going') : e ? 'Paused' : 'Ready'; }
    else if (S.tab === 'clock') { const d = new Date(), h = d.getHours(), p = (n) => String(n).padStart(2, '0'); t = `${S.opt.h24 ? p(h) : h % 12 || 12}:${p(d.getMinutes())}${S.opt.secs ? ':' + p(d.getSeconds()) : ''}`; under = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + (S.opt.h24 ? '' : h < 12 ? ' · morning' : h < 18 ? ' · afternoon' : ' · evening'); }
    if (S.tab !== 'shush') { digits($('#digits'), t, sub); if ($('#under').textContent !== under) $('#under').textContent = under; }
    // the tab title, the note about a tool running elsewhere, and the strip over Shush Snake
    const a = active(), ti = a ? `${a.text()} · ${a.name}` : 'Focus · Jungle pomodoro, timers and stopwatch'; if (document.title !== ti) document.title = ti;
    const el = $('#elsewhere'), show = a && a.tab !== S.tab && S.tab !== 'shush'; if (el.hidden === !!show) el.hidden = !show; if (show) { const x = `${a.name} is running: ${a.text()}. Go back to it`; if (el.textContent !== x) el.textContent = x; el.onclick = () => go(a.tab); }
    if (S.tab === 'shush') { const b = active() || idleTool(); digits($('#strip .digits'), b.text()); }
  }
  function active() { return P.run ? { tab: 'pomo', name: NAME[P.phase], text: () => hms(leftOf(P)) } : TM.run ? { tab: 'timer', name: 'Timer', text: () => hms(leftOf(TM)) } : SW.run ? { tab: 'sw', name: 'Stopwatch', text: () => hms(swNow(), true) } : null; }
  const idleTool = () => ({ tab: 'pomo', name: NAME[P.phase], text: () => hms(leftOf(P)) });

  /* ---------- the parts that only change when something happens ---------- */
  const btn = (act, label, cls = '', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  const switchHTML = (id, label, on) => `<label class="switch"><input type="checkbox" data-sw="${id}" ${on ? 'checked' : ''}><span class="tr" aria-hidden="true"></span><span>${label}</span></label>`;
  function render() {
    document.body.dataset.tab = S.tab; $$('.tabs [role=tab]').forEach((t) => { const on = t.dataset.tab === S.tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    $('#tool').hidden = S.tab === 'shush'; $('#shushPane').hidden = S.tab !== 'shush'; shush();
    // presets
    let ch = '';
    if (S.tab === 'pomo' && !P.group) ch = BUILT.concat(S.saved.filter((x) => x.kind === 'pomo')).map((x) => `<button type="button" class="chip" data-pre="${x.id}" aria-pressed="${S.cfg.id === x.id}"><img src="${K.animalIconURL(x.icon, 30)}" alt=""><span>${ESC(x.name)}<small>${x.f} / ${x.s} / ${x.l} min</small></span></button>`).join('') + `<button type="button" class="chip" data-act="make"><span>+ Make your own<small>or bring one back</small></span></button>`;
    if (S.tab === 'timer') ch = QUICK.map((m) => `<button type="button" class="chip" data-min="${m}" aria-pressed="${TM.dur === m * MIN}">${m < 60 ? m + ' min' : '1 hour'}</button>`).join('') + S.saved.filter((x) => x.kind === 'timer').map((x) => `<button type="button" class="chip" data-tm="${x.id}"><img src="${K.animalIconURL(x.icon, 30)}" alt=""><span>${ESC(x.name)}<small>${long(x.secs)}</small></span></button>`).join('');
    $('#chips').innerHTML = ch;
    // the name over the time
    $('#phase').textContent = S.tab === 'pomo' ? (P.phase === 'wait' ? NAME.wait : P.phase === 'focus' ? `Focus · ${P.round} of ${S.cfg.r}` : NAME[P.phase]) : S.tab === 'timer' ? 'Timer' : S.tab === 'sw' ? 'Stopwatch' : '';
    $('#phase').hidden = S.tab === 'clock';
    // buttons
    let c = '';
    if (S.tab === 'pomo') {
      const g = P.group, begun = P.sess && !P.sess.closed;
      c = P.run ? (P.phase === 'wait' ? '' : btn('p-pause', 'Pause', 'big')) : btn('p-go', leftOf(P) < P.dur ? 'Carry on' : P.phase === 'focus' ? 'Start focus' : 'Start break', g && !g.sync ? 'big' : 'go big');
      if (g && !g.sync) c += btn('g-sync', 'Rejoin the group', 'go'); if (g) c += btn('g-leave', 'Leave group'); else { c += btn('p-skip', P.phase === 'focus' ? 'Skip to break' : 'Skip break') + btn('p-reset', 'Reset round'); if (begun || P.round > 1 || P.phase !== 'focus') c += btn('p-finish', 'Finish session'); }
    } else if (S.tab === 'timer') c = btn(TM.run ? 't-pause' : 't-go', TM.run ? 'Pause' : TM.over ? 'Go again' : TM.left < TM.dur ? 'Carry on' : 'Start', TM.run ? 'big' : 'go big') + btn('t-add', '+1 min') + btn('t-reset', 'Reset');
    else if (S.tab === 'sw') { const e = swNow(); c = btn(SW.run ? 's-pause' : 's-go', SW.run ? 'Pause' : e ? 'Carry on' : 'Start', SW.run ? 'big' : 'go big') + btn('s-lap', 'Lap', '', SW.run ? '' : 'disabled') + btn('s-finish', 'Finish', '', e || SW.run ? '' : 'disabled'); }
    c += bigBtns(); $('#controls').innerHTML = c;
    $('#hint').innerHTML = S.tab === 'pomo' ? (P.group ? '' : nextUp()) : '';
    $('#soundBtn').setAttribute('aria-pressed', S.snd.on); renderGroup(); renderBelow(); wake(); tickText();
  }
  function nextUp() { const c = S.cfg, set = c.r * c.f + (c.r - 1) * c.s; return P.phase === 'focus' ? `Next: <b>${P.round >= c.r ? `long break, ${c.l} min` : `short break, ${c.s} min`}</b>. The whole set takes ${long(set * 60)}.` : `Next: <b>focus, ${c.f} min</b>`; }
  function renderGroup() {
    const g = P.group, el = $('#groupBar'); el.hidden = !(g && S.tab === 'pomo'); if (!g) return; const A = plan(g), end = A[A.length - 1].b; el.classList.toggle('lost', !g.sync);
    el.innerHTML = g.sync ? `<b>${ESC(g.name || 'Focus together')}</b><span>${world() < g.start ? `Starts at ${both(g.start)}` : `In sync with the group · ends at ${both(end)}`}</span>${btn('g-plan', 'Times and link')}` : `<b>Out of sync</b><span>The group has carried on without you. Rejoin to jump to where they are.</span>${btn('g-sync', 'Rejoin the group')}`;
  }
  function studyCard() {
    const D = studyDays(), iso = PF.today(), t = D[iso] ? D[iso].s : 0, n = PF.dayNum(iso), dow = (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7; let wk = 0, st = 0, d = t >= 60 ? n : n - 1;
    for (let i = 0; i <= dow; i++) { const x = D[PF.dayIso(n - i)]; if (x) wk += x.s; } while (D[PF.dayIso(d)] && D[PF.dayIso(d)].s >= 60) { st++; d--; }
    const o = { pomo: P, timer: TM, sw: SW }[S.tab], s = o && o.sess, live = s && !s.closed, secs = Math.round(total(s)), what = { pomo: 'pomodoros', timer: 'timers', sw: 'the stopwatch' }[S.tab], pr = PF.get();
    return `<section class="card" aria-labelledby="stH"><h2 id="stH">Study time</h2><div class="stat">${long(t)}</div><p>today, towards a goal of ${long(S.opt.goal * 60)}</p><div class="meter" role="img" aria-label="${Math.min(100, Math.round(t / S.opt.goal / 0.6))}% of today's goal"><i style="width:${Math.min(100, t / S.opt.goal / 0.6)}%"></i></div><p>${long(wk)} this week${st > 1 ? ` · ${st} days in a row 🔥` : ''}</p>
      ${switchHTML('count', `Count ${what} as study time`, S.count[S.tab])}
      ${s && secs >= 5 ? `<p>${live ? 'This session' : 'Last session'}: ${long(secs)}, ${s.counted ? 'counted' : 'not counted'}. ${live ? '' : `<button type="button" class="btn" data-act="flip" style="margin-top:8px">${s.counted ? 'Take it out' : 'Add it'}</button>`}</p>` : ''}
      <p>${pr ? `<a href="../profiles/">See it on your jungle profile</a>` : `<a href="../profiles/">Make a jungle profile</a> to keep your study time and take it to other devices.`}</p></section>`;
  }
  function renderBelow() {
    let h = '';
    if (S.tab === 'pomo') {
      const left = S.tasks.filter((t) => !t.d).length;
      h = `<section class="card" aria-labelledby="tkH"><h2 id="tkH">What are you working on?</h2>${S.tasks.length ? `<ul class="tasks">${S.tasks.map((t, i) => `<li class="${t.d ? 'done' : ''}"><input type="checkbox" id="tk${i}" data-task="${i}" ${t.d ? 'checked' : ''}><label for="tk${i}">${ESC(t.t)}</label><button type="button" class="mini" data-del="${i}" aria-label="Remove ${ESC(t.t)}">✕</button></li>`).join('')}</ul>` : ''}<form class="addrow" id="addTask"><label class="sr" for="tkIn">Add a task</label><input type="text" id="tkIn" maxlength="120" placeholder="Add a task" autocomplete="off"><button class="btn">Add</button></form>${S.tasks.length ? `<p style="margin-top:10px">${left ? `${left} to go` : 'All done!'}${left < S.tasks.length ? ` · <button type="button" class="btn" data-act="cleartasks">Clear finished</button>` : ''}</p>` : ''}</section>`
        + studyCard() + (P.group ? '' : `<section class="card" aria-labelledby="gpH"><h2 id="gpH">Focus together</h2><p>Study in sync with friends, wherever they are. Pick a start time, send the link, and everyone's rounds and breaks line up.</p>${btn('g-new', 'Set one up')}</section>`);
    } else if (S.tab === 'timer') {
      const s = Math.round(TM.dur / 1000), f = (id, l, v, m) => `<label>${l}<input type="number" inputmode="numeric" id="${id}" min="0" max="${m}" value="${v}"></label>`;
      h = `<section class="card" aria-labelledby="cuH"><h2 id="cuH">Set your own time</h2><form id="hms"><div class="hms">${f('hh', 'Hours', Math.floor(s / 3600), 99)}${f('mm', 'Minutes', Math.floor(s % 3600 / 60), 59)}${f('ss', 'Seconds', s % 60, 59)}</div><div class="row mid"><button class="btn go">Set timer</button>${btn('savetimer', 'Save this timer')}</div></form></section><section class="card" aria-labelledby="lkH"><h2 id="lkH">${ESC(FL.LOOKS[TM.look].name)}</h2><p>${ESC(FL.LOOKS[TM.look].note)}. Choose from races, hunts, the rain pool and more, set how many race, and name the racers.</p><div class="row" style="margin-top:0">${btn('look', 'Change look')}${btn('mine', 'Download or import')}</div></section>` + studyCard();
    } else if (S.tab === 'sw') {
      const L = SW.laps, sp = L.map((t, i) => t - (L[i - 1] || 0)), a = Math.min(...sp), b = Math.max(...sp), full = (ms) => hms(ms, true) + '.' + String(Math.floor(ms % 1000 / 10)).padStart(2, '0');
      h = `<section class="card" aria-labelledby="lpH"><h2 id="lpH">Laps</h2>${L.length ? `<div class="laps" tabindex="0" aria-label="Laps"><table><thead><tr><th>Lap</th><th>Lap time</th><th>Total</th></tr></thead><tbody>${L.map((t, i) => `<tr><td>${i + 1}</td><td class="${L.length > 1 ? (sp[i] === a ? 'fast' : sp[i] === b ? 'slow' : '') : ''}">${full(sp[i])}${L.length > 1 ? (sp[i] === a ? ' fastest' : sp[i] === b ? ' slowest' : '') : ''}</td><td>${full(t)}</td></tr>`).reverse().join('')}</tbody></table></div><div class="row">${btn('copylaps', 'Copy laps')}</div>` : '<p>Press Lap (or L) while it\'s running and your splits show here.</p>'}</section>` + studyCard();
    } else if (S.tab === 'clock') h = `<section class="card" aria-labelledby="ckH"><h2 id="ckH">Clock</h2>${switchHTML('h24', '24-hour time', S.opt.h24)}${switchHTML('secs', 'Show seconds', S.opt.secs)}<div class="row">${btn('look', 'Change look')}</div></section>`;
    const f = document.activeElement, id = f && f.id, v = f && f.value; $('#below').innerHTML = h; if (id && ['tkIn', 'hh', 'mm', 'ss'].includes(id) && $('#' + id)) { $('#' + id).value = v; $('#' + id).focus(); }
  }

  /* ---------- Shush Snake lives in its own locked-down page, shown here in a frame ---------- */
  function shush() {
    const on = S.tab === 'shush', box = $('#shushframe'); $('#bg').classList.toggle('off', on); SND.set({ hush: on });
    if (on && !box.firstChild) { const f = document.createElement('iframe'); f.allow = 'microphone; fullscreen'; f.title = 'Shush Snake, the jungle noise meter'; f.src = '../shush/?embed=1'; box.appendChild(f); }
    if (!on && box.firstChild) box.innerHTML = '';          // leaving the tab turns the mic off
    if (on) { const a = active(), t = a || idleTool(), act = { pomo: P.run ? 'p-pause' : 'p-go', timer: 't-pause', sw: 's-pause' }[t.tab]; $('#strip').innerHTML = `<span class="phase">${ESC(t.name)}</span><div class="digits"></div>${t.tab === 'pomo' && P.phase === 'wait' ? '' : btn(act, a ? 'Pause' : 'Start focus', a ? '' : 'go')}${bigBtns()}`; }
  }

  /* =====================================================================
     DIALOGS
     ===================================================================== */
  const dlg = $('#dlg'); let onClose = null;
  function open(title, html, mount, closing) { if (dlg.open) dlg.close(); $('#dlgH').textContent = title; const body = document.createElement('div'); body.id = 'dlgB'; body.innerHTML = html; $('#dlgB').replaceWith(body); onClose = closing || null;   /* a fresh box each time, so nothing listens twice */ dlg.showModal(); dlg.scrollTop = 0; if (mount) mount($('#dlgB')); }
  dlg.addEventListener('close', () => { const f = onClose; onClose = null; if (f) f(); }); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  function toast(m) { $$('.toast').forEach((t) => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; (dlg.open ? dlg : document.body).appendChild(t); setTimeout(() => t.remove(), 3400); }
  const say = (m) => { $('#live').textContent = m; };
  const seg = (name, list, cur) => `<div class="seg" role="group">${list.map(([v, l, col]) => `<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${col ? `<span class="sw" style="background:${col}"></span>` : ''}${l}</button>`).join('')}</div>`;
  const wireSeg = (b, fn) => b.addEventListener('click', (e) => { const x = e.target.closest('[data-seg]'); if (!x) return; $$(`[data-seg="${x.dataset.seg}"]`, b).forEach((y) => y.setAttribute('aria-pressed', y === x)); fn(x.dataset.seg, x.dataset.v); });
  async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { prompt('Copy this:', t); } }

  /* ---------- looks ---------- */
  function lookDlg() {
    let which = S.tab === 'pomo' && P.phase !== 'focus' && P.phase !== 'wait' ? 'brk' : 'look'; const list = S.tab === 'sw' ? SWLOOKS : S.tab === 'clock' ? CKLOOKS : Object.keys(FL.LOOKS);
    const get = () => (S.tab === 'pomo' ? S.cfg[which] : S.tab === 'timer' ? TM.look : S.tab === 'sw' ? SW.look : S.clock.look), put = (v) => { if (S.tab === 'pomo') S.cfg[which] = v; else if (S.tab === 'timer') TM.look = v; else if (S.tab === 'sw') SW.look = v; else S.clock.look = v; FIN = null; render(); save(); };
    open('Change look', `${S.tab === 'pomo' ? seg('which', [['look', 'While you focus'], ['brk', 'On breaks']], which) : ''}<div class="picks" style="margin-top:12px">${list.map((k) => `<button type="button" class="pick" data-look="${k}"><span class="thumb${k === 'numbers' ? ' num' : ''}">${k === 'numbers' ? '25:00' : ''}</span><b>${FL.LOOKS[k].name}</b><small>${FL.LOOKS[k].note}</small></button>`).join('')}</div>
      <div data-for="race"><h3>The race</h3><div class="flds"><div><span id="rcL">How many racers</span>${seg('racers', [2, 3, 4, 5, 6].map((n) => [n, n]), S.opt.racers)}</div></div><label class="fld" style="margin-top:12px"><span>Name the racers, separated by commas (leave empty for their own names)</span><input type="text" id="rnames" maxlength="200" value="${ESC(S.opt.names)}" placeholder="Team Red, Team Blue"></label><p class="note">Nobody knows who'll win. It's a new race every time.</p></div>
      <div data-for="hunt"><h3>When time runs out</h3>${seg('gentle', [[0, 'Chomp'], [1, 'Gentle (it gets away, dizzy)']], S.opt.gentle ? 1 : 0)}</div>
      <div data-for="branch"><h3>Season</h3>${seg('season', Object.entries(FL.SEASONS), S.opt.season)}</div><div class="row"><button type="button" class="btn go" data-act="close">Done</button></div>`, (b) => {
      const sync = () => { const v = get(), L = FL.LOOKS[v]; $$('.pick', b).forEach((x) => x.setAttribute('aria-pressed', x.dataset.look === v)); $('[data-for=race]', b).hidden = !L.race; $('[data-for=hunt]', b).hidden = !L.hunt; $('[data-for=branch]', b).hidden = v !== 'branch'; };
      wireSeg(b, (n, v) => { if (n === 'which') { which = v; sync(); return; } if (n === 'racers') S.opt.racers = +v; if (n === 'gentle') S.opt.gentle = v === '1'; if (n === 'season') S.opt.season = v; render(); save(); });
      b.addEventListener('click', (e) => { const x = e.target.closest('[data-look]'); if (x) { put(x.dataset.look); sync(); } }); $('#rnames', b).addEventListener('input', (e) => { S.opt.names = str(e.target.value, 200); soon(); }); sync();
      let i = 0; const next = () => { if (!dlg.open || i >= list.length) return; const k = list[i++]; if (k !== 'numbers') { const h = $(`[data-look="${k}"] .thumb`, b); if (h) h.appendChild(FL.thumb(k, 150, 88, k === 'branch' && S.tab === 'clock' ? { mode: 'clock', season: S.opt.season } : { season: S.opt.season })); } setTimeout(next, 10); }; next();
    });
  }

  /* ---------- background ---------- */
  const BGS = { home: ['Home jungle', 'The live one from the front page'], canopy: ['Canopy', 'Sun, clouds, birds and treetops'], floor: ['Forest floor', 'Dark and quiet, with critters'], plain: ['Plain', 'One calm colour'] };
  function applyBg() { backdrop.set(S.bg); const l = live(); if (S.snd.match) matchMix(); SND.set({ phase: S.bg.time === 'live' ? l.phase : S.bg.time }); }
  function matchMix() { const l = live(), w = S.bg.wx === 'live' ? l.wx : S.bg.wx; S.snd.mix = Object.assign({}, SND.PRESET[S.bg.id]); if (S.bg.id !== 'plain' && /drizzle|rain|heavy|storm/.test(w)) S.snd.mix.rain = w === 'drizzle' ? 0.35 : 0.75; SND.set({ mix: S.snd.mix }); }
  function sceneDlg() {
    open('Background', `<div class="picks">${Object.keys(BGS).map((k) => `<button type="button" class="pick" data-bg="${k}"><span class="thumb"></span><b>${BGS[k][0]}</b><small>${BGS[k][1]}</small></button>`).join('')}</div>
      <div data-for="sky"><h3>Time of day</h3>${seg('time', [['live', 'Match London'], ['dawn', 'Dawn'], ['day', 'Day'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']], S.bg.time)}</div><div data-for="wx"><h3>Weather</h3><div id="wxs"></div></div><div data-for="plain"><h3>Colour</h3>${seg('plain', Object.entries(FB.PLAIN).map(([k, v]) => [k, v[1], v[0]]), S.bg.plain)}</div><div class="row"><button type="button" class="btn go" data-act="close">Done</button></div>`, (b) => {
      const sync = () => { $$('[data-bg]', b).forEach((x) => x.setAttribute('aria-pressed', x.dataset.bg === S.bg.id)); $('[data-for=sky]', b).hidden = S.bg.id === 'plain' || S.bg.id === 'floor'; $('[data-for=wx]', b).hidden = S.bg.id === 'plain'; $('[data-for=plain]', b).hidden = S.bg.id !== 'plain'; $('#wxs', b).innerHTML = seg('wx', [['live', 'Match Liverpool'], ['clear', 'Clear'], ['rain', 'Rain']].concat(S.bg.id === 'home' ? [['storm', 'Storm'], ['snow', 'Snow']] : []), S.bg.wx); };
      wireSeg(b, (n, v) => { S.bg[n] = v; applyBg(); save(); }); b.addEventListener('click', (e) => { const x = e.target.closest('[data-bg]'); if (x) { S.bg.id = x.dataset.bg; if (S.bg.id !== 'home' && /storm|snow/.test(S.bg.wx)) S.bg.wx = 'live'; applyBg(); sync(); save(); } }); sync();
      ['canopy', 'floor', 'plain'].forEach((k, i) => setTimeout(() => { const h = $(`[data-bg="${k}"] .thumb`, b); if (h) h.appendChild(FB.thumb(k, S.bg.plain)); }, 20 + i * 30)); const im = new Image(); im.alt = ''; im.src = '../share/home.jpg'; $('[data-bg=home] .thumb', b).appendChild(im);
    });
  }

  /* ---------- sounds ---------- */
  function soundDlg() {
    const sl = (id, l, v) => `<label class="slide"><span>${l}</span><input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-sl="${id}"><output>${Math.round(v * 100)}%</output></label>`, m = S.snd.mix;
    open('Sounds', `${switchHTML('snd', 'Jungle soundscape', S.snd.on)}${sl('vol', 'Volume', S.snd.vol)}<h3>What you hear</h3>${switchHTML('match', 'Match the background', S.snd.match)}${sl('birds', 'Birds and monkeys', m.birds)}${sl('bugs', 'Insects and frogs', m.bugs)}${sl('rain', 'Rain', m.rain)}${sl('river', 'River and leaves', m.river)}
      <h3>When time's up</h3>${seg('alarm', Object.entries(SND.ALARM).map(([k, v]) => [k, v[0]]), S.snd.alarm)}${sl('avol', 'Alarm volume', S.snd.avol)}${switchHTML('tick', 'Hear the drips in the rain pool', S.snd.tick)}<div class="row">${btn('testalarm', 'Test the alarm')}<button type="button" class="btn go" data-act="close">Done</button></div>`, (b) => {
      const show = () => ['birds', 'bugs', 'rain', 'river'].forEach((k) => { const i = $(`[data-sl=${k}]`, b); i.value = Math.round(S.snd.mix[k] * 100); i.nextElementSibling.textContent = i.value + '%'; });
      b.addEventListener('input', (e) => { const i = e.target.closest('[data-sl]'); if (!i) return; const k = i.dataset.sl, v = i.value / 100; i.nextElementSibling.textContent = i.value + '%'; if (k === 'vol') { S.snd.vol = v; SND.set({ vol: v }); } else if (k === 'avol') { S.snd.avol = v; SND.set({ avol: v }); } else { S.snd.mix[k] = v; S.snd.match = false; $('[data-sw=match]', b).checked = false; SND.set({ mix: S.snd.mix }); } soon(); });
      b.addEventListener('change', (e) => { const w = e.target.dataset.sw; if (w === 'snd') { S.snd.on = e.target.checked; SND.set({ on: S.snd.on }); $('#soundBtn').setAttribute('aria-pressed', S.snd.on); } if (w === 'match') { S.snd.match = e.target.checked; if (S.snd.match) { matchMix(); show(); } } if (w === 'tick') { S.snd.tick = e.target.checked; SND.wake(); } soon(); });
      wireSeg(b, (n, v) => { S.snd.alarm = v; SND.alarm(v, 1); save(); });
    });
  }

  /* ---------- settings ---------- */
  function setDlg() {
    const o = S.opt; open('Settings', `${switchHTML('autoB', 'Start breaks by themselves', o.autoB)}${switchHTML('autoF', 'Start the next round by itself after a break', o.autoF)}${switchHTML('notify', 'Show a notification when time\'s up', o.notify)}${switchHTML('wake', 'Keep the screen on while something\'s running', o.wake)}${switchHTML('h24', '24-hour time', o.h24)}
      <h3>Daily study goal</h3>${seg('goal', [[30, '30 min'], [60, '1 h'], [120, '2 h'], [180, '3 h'], [240, '4 h'], [360, '6 h']], o.goal)}<h3>Your pomodoros and timers</h3><div class="row" style="margin-top:0">${btn('mine', 'Save, download or import')}</div>
      <h3>Keyboard</h3><p class="note" style="margin-top:0">Space starts and pauses. B fills this tab with the timer, F fills the whole screen, L is lap, M turns the jungle sounds on and off, and 1 to 5 switch tabs.</p><div class="row"><button type="button" class="btn go" data-act="close">Done</button></div>`, (b) => {
      wireSeg(b, (n, v) => { o.goal = +v; render(); save(); });
      b.addEventListener('change', async (e) => { const w = e.target.dataset.sw; if (!w) return; if (w === 'notify' && e.target.checked) { if (!('Notification' in window)) { e.target.checked = false; toast('This browser can\'t show notifications.'); return; } const r = await Notification.requestPermission(); if (r !== 'granted') { e.target.checked = false; toast('Your browser blocked notifications for this site.'); return; } } o[w] = e.target.checked; render(); save(); });
    });
  }

  /* ---------- make, save, download and import ---------- */
  const pack = (x) => Object.assign({ app: 'harry-focus', v: 1 }, x), safeName = (s) => K.slugify(s).slice(0, 40) || 'pomodoro';
  function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })); a.download = name + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  const keepNote = () => (K.Consent.allowed() ? 'Saved on this device. Download a copy too, so you can bring it back if your browser clears its storage.' : 'You haven\'t allowed storage, so this only lasts for this visit. Download it to keep it, or <a href="../cookies" data-consent-open>allow storage</a>.');
  const setup = () => ({ bg: Object.assign({}, S.bg), mix: Object.assign({}, S.snd.mix), opt: { gentle: S.opt.gentle, racers: S.opt.racers, names: S.opt.names, season: S.opt.season, autoB: S.opt.autoB, autoF: S.opt.autoF } });
  function edit(x) {
    const old = !!(x && x.id && S.saved.some((y) => y.id === x.id)), d = Object.assign({ name: '', icon: 'toucan', f: 25, s: 5, l: 15, r: 4, look: 'branch', brk: 'rain' }, x), f = (id, l, a, b) => `<label class="fld"><span>${l}</span><input type="number" inputmode="numeric" data-f="${id}" min="${a}" max="${b}" value="${d[id]}"></label>`, sel = (id, l) => `<label class="fld"><span>${l}</span><select data-f="${id}">${Object.entries(FL.LOOKS).map(([k, v]) => `<option value="${k}" ${d[id] === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>`;
    open(old ? 'Change your pomodoro' : 'Make your own pomodoro', `<label class="fld"><span>Name</span><input type="text" data-f="name" maxlength="40" value="${ESC(d.name)}" placeholder="Biology revision"></label><h3>Icon</h3><div class="icons">${K.ICON_ANIMALS.filter((k) => k !== 'leaf').map((k) => `<button type="button" data-ic="${k}" aria-label="${ESC(K.ANIMAL_LABELS[k])}" aria-pressed="${k === d.icon}"><img src="${K.animalIconURL(k, 30)}" alt=""></button>`).join('')}</div>
      <h3>Lengths, in minutes</h3><div class="flds">${f('f', 'Focus', 1, 180)}${f('s', 'Short break', 1, 60)}${f('l', 'Long break', 1, 90)}${f('r', 'Rounds before the long break', 1, 12)}</div><p class="note" id="sum"></p><h3>Looks</h3><div class="flds">${sel('look', 'While you focus')}${sel('brk', 'On breaks')}</div><p class="note">It also remembers the background, sounds, racers and season you have on now.</p>
      <div class="row"><button type="button" class="btn go" id="edSave">Save</button><button type="button" class="btn" id="edDown">Save and download</button>${old ? '<button type="button" class="btn danger" id="edDel">Delete</button>' : btn('import', 'Import a file')}</div><p class="note">${keepNote()}</p>`, (b) => {
      const grab = () => cleanSaved(Object.assign({ id: old ? d.id : uid(), kind: 'pomo', icon: d.icon }, setup(), Object.fromEntries($$('[data-f]', b).map((i) => [i.dataset.f, i.value])))), sum = () => { const q = grab(); $('#sum', b).textContent = `${q.r} round${q.r > 1 ? 's' : ''}: ${long(q.r * q.f * 60)} of focus, ${long((q.r * q.f + (q.r - 1) * q.s) * 60)} in all, then a ${q.l}-minute break.`; };
      b.addEventListener('input', sum); sum(); b.addEventListener('click', (e) => { const i = e.target.closest('[data-ic]'); if (i) { d.icon = i.dataset.ic; $$('[data-ic]', b).forEach((y) => y.setAttribute('aria-pressed', y === i)); } });
      const keep = (dl) => { const q = grab(), at = S.saved.findIndex((y) => y.id === q.id); if (at >= 0) S.saved[at] = q; else S.saved.push(q); save(); if (dl) download('pomodoro-' + safeName(q.name), pack(q)); dlg.close(); use(q); toast(`“${q.name}” is saved${dl ? ' and downloaded' : ''}.`); };
      $('#edSave', b).onclick = () => keep(false); $('#edDown', b).onclick = () => keep(true); if (old) $('#edDel', b).onclick = (e) => { const t = e.currentTarget; if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Delete it? Press again'; return; } S.saved = S.saved.filter((y) => y.id !== d.id); if (S.cfg.id === d.id) S.cfg = Object.assign({}, BUILT[0]); if (!P.run) toPhase('focus', 1, false); dlg.close(); render(); save(); toast('Deleted.'); };
    });
  }
  function use(x) {
    if (x.kind === 'timer') { TM.look = x.look; setTimer(x.secs * 1000); }
    else { if (P.run) pausePomo(); if (P.sess) { logSync(P.sess); P.sess.closed = true; } S.cfg = { id: x.id, name: x.name, icon: x.icon, f: x.f, s: x.s, l: x.l, r: x.r, look: x.look, brk: x.brk }; toPhase('focus', 1, false); }
    if (x.opt) Object.assign(S.opt, x.opt); if (x.bg) { S.bg = Object.assign({}, x.bg); if (x.mix) S.snd.match = false; applyBg(); } if (x.mix) { S.snd.mix = Object.assign({}, x.mix); SND.set({ mix: S.snd.mix }); }
    FIN = null; render(); save();
  }
  function mineDlg() {
    open('Your pomodoros and timers', `${S.saved.length ? `<ul class="saved">${S.saved.map((x) => `<li><img src="${K.animalIconURL(x.icon, 30)}" alt="" width="34" height="34" style="object-fit:contain;image-rendering:pixelated"><span class="nm"><b>${ESC(x.name)}</b><small>${x.kind === 'timer' ? `Timer, ${long(x.secs)}` : `${x.f} / ${x.s} / ${x.l} min, ${x.r} rounds`} · ${FL.LOOKS[x.look].name}</small></span><button type="button" class="btn" data-do="use" data-id="${x.id}">Use</button>${x.kind === 'pomo' ? `<button type="button" class="btn" data-do="edit" data-id="${x.id}">Edit</button>` : ''}<button type="button" class="btn" data-do="down" data-id="${x.id}">Download</button><button type="button" class="mini" data-do="del" data-id="${x.id}" aria-label="Delete ${ESC(x.name)}">✕</button></li>`).join('')}</ul>` : '<p>Nothing saved yet. Make your own pomodoro, or save a timer, and it\'ll be here.</p>'}
      <div class="row">${btn('make', '+ New pomodoro')}${btn('import', 'Import a file', 'go')}${S.saved.length > 1 ? btn('downall', 'Download them all') : ''}</div><p class="note">${S.saved.length ? keepNote() : 'Got one you downloaded before? Import it here, or drop the file anywhere on the page.'}</p>`, (b) => {
      b.addEventListener('click', (e) => { const t = e.target.closest('[data-do]'); if (!t) return; const x = S.saved.find((y) => y.id === t.dataset.id); if (!x) return; if (t.dataset.do === 'use') { dlg.close(); S.tab = x.kind === 'timer' ? 'timer' : 'pomo'; use(x); } if (t.dataset.do === 'edit') edit(x); if (t.dataset.do === 'down') download((x.kind === 'timer' ? 'timer-' : 'pomodoro-') + safeName(x.name), pack(x)); if (t.dataset.do === 'del') { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Sure?'; t.style.width = 'auto'; return; } S.saved = S.saved.filter((y) => y !== x); save(); render(); mineDlg(); } });
    });
  }
  async function importFiles(files) {
    let got = [], bad = 0; for (const f of files) { try { if (f.size > 200000) throw 0; const j = JSON.parse(await f.text()); if (!j || j.app !== 'harry-focus') throw 0; (Array.isArray(j.items) ? j.items : [j]).slice(0, 60).forEach((x) => { const q = cleanSaved(x); if (q) got.push(q); }); } catch (e) { bad++; } }
    got.forEach((q) => { const at = S.saved.findIndex((y) => y.id === q.id); if (at >= 0) S.saved[at] = q; else S.saved.push(q); }); save();
    if (!got.length) { toast('That isn\'t a Focus file. Look for the .json you downloaded from this page.'); return; }
    if (dlg.open) dlg.close(); if (got.length === 1 && !P.run && !P.group) { S.tab = got[0].kind === 'timer' ? 'timer' : 'pomo'; use(got[0]); } else render(); toast(got.length === 1 ? `“${got[0].name}” is back.` : `${got.length} brought back.${bad ? ` ${bad} file${bad > 1 ? 's' : ''} couldn't be read.` : ''}`);
  }
  function saveTimerDlg() { open('Save this timer', `<label class="fld"><span>Name</span><input type="text" id="tmN" maxlength="40" placeholder="Times tables"></label><p class="note">${long(TM.dur / 1000)}, ${FL.LOOKS[TM.look].name}, with the racers, background and sounds you have on now.</p><div class="row"><button type="button" class="btn go" id="tmS">Save</button><button type="button" class="btn" id="tmD">Save and download</button></div><p class="note">${keepNote()}</p>`, (b) => { const ic = { sloths: 'sloth', frogs: 'frog', birds: 'macaw', jaguar: 'jaguar', snake: 'snake' }[TM.look] || 'toucan', go = (dl) => { const q = cleanSaved(Object.assign({ kind: 'timer', name: $('#tmN', b).value || `${long(TM.dur / 1000)} timer`, icon: ic, look: TM.look, secs: TM.dur / 1000 }, setup())); S.saved.push(q); save(); if (dl) download('timer-' + safeName(q.name), pack(q)); dlg.close(); render(); toast(`“${q.name}” is saved.`); }; $('#tmS', b).onclick = () => go(false); $('#tmD', b).onclick = () => go(true); }); }

  /* ---------- Focus together ---------- */
  const schedHTML = (g) => { const t = world(); return `<table class="sched"><thead><tr><th>What</th><th>Starts (GMT)</th><th>Ends (GMT)</th></tr></thead><tbody>${plan(g).map((x) => `<tr class="${t >= x.a && t < x.b ? 'now' : ''}"><td>${x.k === 'focus' ? `Focus ${x.i}` : NAME[x.k]}</td><td>${gmt(x.a)}</td><td>${gmt(x.b)}</td></tr>`).join('')}</tbody></table>`; };
  const dayOf = (t) => (new Date(t).toISOString().slice(0, 10) === new Date(world()).toISOString().slice(0, 10) ? 'today' : new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }));
  const invite = (g) => { const A = plan(g); return `${g.name ? g.name + ': f' : 'F'}ocus together in the jungle, ${dayOf(g.start)} at ${gmt(g.start)} GMT\n${g.r} × ${g.f} min focus, ${g.s} min breaks${g.l ? `, then a ${g.l} min long break` : ''}. Finishes ${gmt(A[A.length - 1].b)} GMT.\nEveryone's timer stays in sync: ${linkOf(g)}`; };
  function groupDlg() {
    const c = S.cfg, g = { f: c.f, s: c.s, l: c.l, r: c.r, look: c.look, brk: c.brk, name: '' }; let how = '5'; const f = (id, l, a, b) => `<label class="fld"><span>${l}</span><input type="number" inputmode="numeric" data-g="${id}" min="${a}" max="${b}" value="${g[id]}"></label>`;
    open('Focus together', `<label class="fld"><span>Session name (optional, friends will see it)</span><input type="text" data-g="name" maxlength="40" placeholder="History mock revision"></label><h3>Start</h3>${seg('how', [['2', 'In 2 min'], ['5', 'In 5 min'], ['10', 'In 10 min'], ['half', 'Next half hour'], ['at', 'Pick a time']], how)}<label class="fld" id="atBox" style="margin-top:10px" hidden><span>Start time, on your clock</span><input type="time" id="at"></label>
      <h3>Lengths, in minutes</h3><div class="flds">${f('f', 'Focus', 1, 180)}${f('s', 'Short break', 1, 60)}${f('r', 'Rounds', 1, 12)}${f('l', 'Long break at the end (0 for none)', 0, 90)}</div><div id="gOut"></div><div class="row"><button type="button" class="btn go" id="gGo">Copy the invite and join</button><button type="button" class="btn" id="gLink">Copy just the link</button>${navigator.share ? '<button type="button" class="btn" id="gShare">Share</button>' : ''}</div><p class="note">There's no sign-up and no server. The link carries the times, and each person's device works out where the group is. You won't see who has joined.</p>`, (b) => {
      const base = () => { const t = world(); if (how === 'half') return Math.ceil((t + MIN) / (30 * MIN)) * 30 * MIN; if (how === 'at' && $('#at', b).value) { const [h, m] = $('#at', b).value.split(':').map(Number), d = new Date(t); d.setHours(h, m, 0, 0); if (d.getTime() < t) d.setDate(d.getDate() + 1); return d.getTime(); } return Math.ceil((t + (+how || 5) * MIN - MIN / 2) / MIN) * MIN; };
      const draw = () => { $$('[data-g]', b).forEach((i) => { const k = i.dataset.g; g[k] = k === 'name' ? str(i.value, 40) : num(i.value, +i.min, +i.max, { f: 25, s: 5, l: 0, r: 4 }[k]); }); g.start = base(); $('#gOut', b).innerHTML = `<h3>${dayOf(g.start) === 'today' ? 'Today' : dayOf(g.start)}, starting ${both(g.start)}</h3>${schedHTML(g)}<div class="linkbox">${ESC(linkOf(g))}</div>`; };
      wireSeg(b, (n, v) => { how = v; $('#atBox', b).hidden = v !== 'at'; draw(); }); b.addEventListener('input', draw); draw();
      $('#gLink', b).onclick = () => { draw(); copy(linkOf(g), 'Link copied'); }; $('#gGo', b).onclick = async () => { draw(); await copy(invite(g), 'Invite copied. Send it to your friends.'); dlg.close(); joinGroup(Object.assign({}, g)); toast('Invite copied. Send it to your friends.'); }; if ($('#gShare', b)) $('#gShare', b).onclick = () => { draw(); navigator.share({ text: invite(g) }).then(() => { dlg.close(); joinGroup(Object.assign({}, g)); }).catch(() => {}); };
    });
  }
  function planDlg() { const g = P.group; if (!g) return; open(g.name || 'Focus together', `<p>Starting ${both(g.start)}. All times are in GMT so they're the same for everyone.</p>${schedHTML(g)}<div class="linkbox">${ESC(linkOf(g))}</div><div class="row"><button type="button" class="btn go" id="c1">Copy invite</button><button type="button" class="btn" id="c2">Copy link</button></div>`, (b) => { $('#c1', b).onclick = () => copy(invite(g), 'Invite copied'); $('#c2', b).onclick = () => copy(linkOf(g), 'Link copied'); }); }
  function askJoin(g) {
    const A = plan(g), t = world(), end = A[A.length - 1].b, at = A.find((x) => t >= x.a && t < x.b), clear = () => { try { history.replaceState(null, '', location.pathname); } catch (e) { /* fine */ } };
    if (t >= end) { clear(); open('That session has finished', `<p>${g.name ? `“${ESC(g.name)}”` : 'It'} ran on ${ESC(dayOf(g.start))} and ended at ${both(end)}.</p><div class="row">${btn('g-new', 'Set up a new one', 'go')}<button type="button" class="btn" data-act="close">Close</button></div>`); return; }
    open(g.name || 'Focus together', `<p class="bigline" style="font:400 24px/1.25 var(--big);margin:0 0 8px;color:var(--gold)">${t < g.start ? `Starts ${dayOf(g.start)} at ${both(g.start)}` : at.k === 'focus' ? `On now: focus ${at.i} of ${g.r}, ${long((at.b - t) / 1000)} left` : `On now: ${NAME[at.k].toLowerCase()}, ${long((at.b - t) / 1000)} left`}</p><p>${g.r} rounds of ${g.f} minutes with ${g.s}-minute breaks${g.l ? `, then a ${g.l}-minute long break` : ''}. Your timer will match everyone else's.</p>${schedHTML(g)}<div class="row"><button type="button" class="btn go" id="jn">Join in</button><button type="button" class="btn" data-act="close">Not now</button></div>`, (b) => { $('#jn', b).onclick = () => { onClose = null; dlg.close(); clear(); joinGroup(g); }; }, clear);
  }
  function pauseAsk() { open('Pause and lose sync?', `<p>The group won't pause with you. If you pause, your timer falls behind everyone else's, and you'll need to press <b>Rejoin the group</b> to catch up.</p><div class="row"><button type="button" class="btn go" data-act="close">Keep going</button><button type="button" class="btn" id="pz">Pause anyway</button></div>`, (b) => { $('#pz', b).onclick = () => { dlg.close(); if (!P.group) return; pausePomo(); P.group.sync = false; render(); save(); }; }); }

  /* ---------- yay ---------- */
  function celebrate(o) {
    const s = o.sess, secs = Math.round(total(s)), delay = document.hidden || reduce ? 0 : FINLEN - 300;
    const cast = ['sloth', 'toucan', 'frog', 'macaw'], shown = () => (secs >= 1 ? (s.counted ? `${long(secs)} added to your study time` : `${long(secs)}, not counted as study time`) : '');
    setTimeout(() => {
      open(o.title, `<div class="yay"><canvas id="confetti" aria-hidden="true"></canvas><div class="party" aria-hidden="true">${cast.map((k) => `<img src="${K.animalIconURL(k, 40)}" alt="">`).join('')}</div><p class="bigline">${ESC(o.line)}</p>${secs >= 1 ? `<div class="counted"><span id="cnt">${shown()}</span><button type="button" class="btn" id="flip">${s.counted ? 'Take it out' : 'Add it'}</button></div>` : ''}<p>${todayLine()}</p>
        <div class="row mid">${o.set ? `<button type="button" class="btn go big" data-act="close">${P.phase === 'long' ? 'Enjoy the long break' : 'Take a break'}</button>${o.group ? '' : '<button type="button" class="btn" id="again">Start another study</button>'}` : `<button type="button" class="btn go big" id="again">${o.timer && !s.counted ? 'Go again' : 'Start another study'}</button><button type="button" class="btn" data-act="close">I'm done for now</button>`}</div>${PF.get() ? '' : '<p class="note">Want to keep your study streak? <a href="../profiles/">Make a jungle profile</a>. No sign-up needed.</p>'}</div>`, (b) => {
        const fl = $('#flip', b); if (fl) fl.onclick = () => { s.counted = !s.counted; logSync(s); $('#cnt', b).textContent = shown(); fl.textContent = s.counted ? 'Take it out' : 'Add it'; render(); save(); };
        const ag = $('#again', b); if (ag) ag.onclick = () => { dlg.close(); FIN = null; if (o.timer) { TM.over = true; act('t-go'); } else if (o.sw) { SW.acc = 0; SW.laps = []; act('s-go'); } else { toPhase('focus', 1, true); render(); save(); } };
        confetti($('#confetti', b)); if (!o.quiet) SND.sfx('win');
      });
    }, o.now ? 0 : delay);
  }
  function todayLine() { const D = studyDays(), t = D[PF.today()] ? D[PF.today()].s : 0; return t < 1 ? '' : t >= S.opt.goal * 60 ? `That's ${long(t)} today. You've hit your goal!` : `That's ${long(t)} today, out of your ${long(S.opt.goal * 60)} goal.`; }
  function confetti(cv) {
    if (reduce) return; const px = 4, W = cv.width = Math.ceil(innerWidth / px), H = cv.height = Math.ceil(innerHeight / px), c = cv.getContext('2d'), col = ['#82d044', '#c2ea6a', '#4cae3a', '#f6d24a', '#f0803a', '#e0a8f0', '#58b8da'], a = Array.from({ length: 110 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 14 + Math.random() * 22, p: Math.random() * 6, c: col[Math.random() * col.length | 0] })), t0 = performance.now();
    (function f() { const t = (performance.now() - t0) / 1000; c.clearRect(0, 0, W, H); if (t > 7 || !cv.isConnected || !dlg.open) return; a.forEach((q) => { const y = q.y + t * q.v, x = q.x + Math.sin(t * 2 + q.p) * 5, w = 1 + Math.abs(Math.sin(t * 4 + q.p)) * 2; c.fillStyle = q.c; c.fillRect(Math.round(x), Math.round(y), Math.round(w), 2); }); setTimeout(f, 60); })();
  }

  /* =====================================================================
     WHAT THE BUTTONS DO
     ===================================================================== */
  function act(a) {
    SND.wake();
    switch (a) {
      case 'p-go': runPomo(); SND.sfx('go'); break;
      case 'p-pause': if (inSync()) { pauseAsk(); return; } pausePomo(); SND.sfx('stop'); break;
      case 'p-skip': { const run = P.run; if (P.phase === 'focus') { accrue(P, 'pomo', P.run ? P.endAt : P.sess ? P.sess.lt : 0); logSync(P.sess); const set = P.round >= S.cfg.r; toPhase(set ? 'long' : 'short', P.round, run && S.opt.autoB); } else toPhase('focus', P.phase === 'long' ? 1 : P.round + 1, run && S.opt.autoF); FIN = null; break; }
      case 'p-reset': if (P.run) pausePomo(); toPhase(P.phase, P.round, false); break;
      case 'p-finish': { if (P.run) pausePomo(); const s = P.sess; toPhase('focus', 1, false); if (s && !s.closed && total(s) >= 1) { s.closed = true; logSync(s); celebrate({ sess: s, title: s.n >= S.cfg.r ? 'Yay, you did it!' : 'Nice work!', line: `You focused for ${long(total(s))}.`, now: true }); } break; }
      case 't-go': runTimer(); SND.sfx('go'); break;
      case 't-pause': accrue(TM, 'timer', TM.endAt); TM.left = leftOf(TM); TM.run = false; logSync(TM.sess); SND.sfx('stop'); break;
      case 't-add': { const l = leftOf(TM) + MIN; if (TM.over) { TM.over = false; TM.dur = 0; } TM.dur = Math.min(359999000, TM.dur + MIN); TM.left = l; if (TM.run) TM.endAt += MIN; break; }
      case 't-reset': if (TM.run) accrue(TM, 'timer', TM.endAt); setTimer(TM.dur); return;
      case 's-go': if (!SW.sess || SW.sess.closed) SW.sess = newSess('sw'); SW.sess.lt = now(); SW.from = now(); SW.run = true; others('sw'); SND.sfx('go'); break;
      case 's-pause': accrue(SW, 'sw'); SW.acc = swNow(); SW.run = false; logSync(SW.sess); SND.sfx('stop'); break;
      case 's-lap': if (SW.run) lap(); return;
      case 's-finish': { if (SW.run) { accrue(SW, 'sw'); SW.acc = swNow(); SW.run = false; } const s = SW.sess, e = SW.acc; if (s && !s.closed) { s.closed = true; s.n++; logSync(s); celebrate({ sess: s, title: s.counted ? 'Yay, you did it!' : 'Stopped', line: `${long(e / 1000)} on the stopwatch.`, now: true, sw: true }); } SW.acc = 0; SW.laps = []; break; }
      case 'g-new': groupDlg(); return; case 'g-plan': planDlg(); return; case 'g-leave': leaveGroup(); return;
      case 'g-sync': if (P.run && P.phase === 'focus') accrue(P, 'pomo', P.endAt); P.group.sync = true; P.group.at = -1; P.run = false; checkClock(); groupSync(true); if (P.group) toast('Back in sync.'); return;
      case 'look': lookDlg(); return; case 'make': edit(null); return; case 'mine': mineDlg(); return; case 'import': $('#file').click(); return; case 'savetimer': saveTimerDlg(); return;
      case 'downall': download('my-focus-timers', { app: 'harry-focus', v: 1, items: S.saved }); return;
      case 'testalarm': SND.alarm(S.snd.alarm, 1); return; case 'close': dlg.close(); return; case 'small': big(false); return; case 'fill': big('tab'); return; case 'full': big('full'); return;
      case 'cleartasks': S.tasks = S.tasks.filter((t) => !t.d); renderBelow(); save(); return;
      case 'copylaps': copy(SW.laps.map((t, i) => `Lap ${i + 1}: ${hms(t - (SW.laps[i - 1] || 0), true)}.${String(Math.floor((t - (SW.laps[i - 1] || 0)) % 1000 / 10)).padStart(2, '0')}`).join('\n'), 'Laps copied'); return;
      case 'flip': { const o = { pomo: P, timer: TM, sw: SW }[S.tab], s = o.sess; s.counted = !s.counted; logSync(s); setTimeout(renderBelow, 90); save(); return; }
      default: return;
    }
    render(); save();
  }
  function go(tab) { S.tab = tab; FIN = null; render(); soon(); }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act],[data-pre],[data-min],[data-tm],[data-tab][role=tab],[data-del],[data-consent-open]'); if (!t) return;
    if (t.hasAttribute('data-consent-open')) { e.preventDefault(); if (dlg.open) dlg.close(); K.Consent.banner('../cookies', true); return; }
    if (t.dataset.act) act(t.dataset.act); else if (t.getAttribute('role') === 'tab') go(t.dataset.tab);
    else if (t.dataset.pre) { const id = t.dataset.pre, x = BUILT.concat(S.saved).find((y) => y.id === id); if (S.cfg.id === id && S.saved.includes(x)) { edit(x); return; } if (x) use(x); }
    else if (t.dataset.min) setTimer(t.dataset.min * MIN); else if (t.dataset.tm) use(S.saved.find((y) => y.id === t.dataset.tm)); else if (t.dataset.del) { S.tasks.splice(+t.dataset.del, 1); renderBelow(); save(); }
  });
  $('.tabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = $$('.tabs [role=tab]'), i = (l.findIndex((x) => x.dataset.tab === S.tab) + d + l.length) % l.length; go(l[i].dataset.tab); l[i].focus(); });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'addTask') { e.preventDefault(); const v = str($('#tkIn').value, 120); if (v) { S.tasks.push({ t: v, d: false }); $('#tkIn').value = ''; renderBelow(); save(); } }
    if (e.target.id === 'hms') { e.preventDefault(); const v = (id, m) => num($(id).value, 0, m, 0), s = v('#hh', 99) * 3600 + v('#mm', 59) * 60 + v('#ss', 59); if (document.activeElement) document.activeElement.blur(); if (s > 0) setTimer(s * 1000); else toast('Set at least one second.'); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (t.dataset.task) { S.tasks[+t.dataset.task].d = t.checked; renderBelow(); save(); } if (dlg.contains(t)) return;
    if (t.dataset.sw === 'count') { S.count[S.tab] = t.checked; const o = { pomo: P, timer: TM, sw: SW }[S.tab]; if (o.sess && !o.sess.closed) { o.sess.counted = t.checked; logSync(o.sess); } setTimeout(renderBelow, 90); save(); }
    if (t.dataset.sw === 'h24' || t.dataset.sw === 'secs') { S.opt[t.dataset.sw] = t.checked; save(); }
  });
  $('#sceneBtn').onclick = sceneDlg; $('#soundBtn').onclick = soundDlg; $('#setBtn').onclick = setDlg; $('#lookBtn').onclick = lookDlg; $('#fullBtn').onclick = () => big('full'); $('#fillBtn').onclick = () => big('tab');
  $('#file').addEventListener('change', (e) => { importFiles([...e.target.files]); e.target.value = ''; });
  addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) importFiles([...e.dataTransfer.files]); });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || dlg.open || e.target.closest('input,textarea,select,[contenteditable]')) return; const k = e.key.toLowerCase();
    if (k === ' ') { if (e.target.closest('button,a,summary')) return; e.preventDefault(); const b = $('#controls .btn.big') || $('#strip .btn'); if (b) b.click(); }
    else if (k === 'f') big(isFull() ? wasTab && 'tab' : 'full'); else if (k === 'b') big(!document.body.classList.contains('big') && 'tab'); else if (k === 'escape') big(false); else if (k === 'l' && S.tab === 'sw' && SW.run) lap(); else if (k === 'm') { S.snd.on = !S.snd.on; SND.set({ on: S.snd.on }); render(); soon(); toast(S.snd.on ? 'Jungle sounds on' : 'Jungle sounds off'); } else if (k >= '1' && k <= '5') go(['pomo', 'timer', 'sw', 'clock', 'shush'][k - 1]);
  });

  /* ---------- full screen, keeping the screen on, notifications ---------- */
  /* big('tab') fills this browser tab, big('full') fills the whole screen, big(false) goes back to the normal page */
  const root = document.documentElement, askFull = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement); let wasTab = false;
  function big(to) {
    const was = document.body.classList.contains('big'); document.body.classList.toggle('big', !!to);
    if (to === 'full') { wasTab = was && !isFull(); if (askFull && !isFull()) { const r = askFull.call(root); if (r && r.catch) r.catch(() => {}); } } else { wasTab = to === 'tab'; if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    if (to) scrollTo(0, 0); render(); poke();
  }
  // leaving full screen (Esc, or the browser's own button) goes back to whichever view you came from
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((n) => document.addEventListener(n, () => { if (!isFull() && document.body.classList.contains('big') && !wasTab) big(false); else render(); }));
  const bigBtns = () => (!document.body.classList.contains('big') ? '' : (isFull() ? btn('fill', 'Back to the tab') : askFull ? btn('full', 'Full screen') : '') + btn('small', 'Exit big view'));
  let idle; function poke() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (document.body.classList.contains('big') && !dlg.open) document.body.classList.add('idle'); }, 3200); } ['pointermove', 'pointerdown', 'keydown'].forEach((n) => addEventListener(n, poke, { passive: true }));
  let lock = null, asking = false; async function wake() { const want = S.opt.wake && !document.hidden && (P.run || TM.run || SW.run); if (!navigator.wakeLock || asking) return; try { if (want && !lock) { asking = true; lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!want && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } asking = false; }
  function notify(t) { if (!S.opt.notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return; try { const n = new Notification('Focus', { body: t, icon: '../favicon-512.png', tag: 'harry-focus' }); n.onclick = () => { window.focus(); n.close(); }; } catch (e) { /* some phones only allow these from apps */ } }

  /* =====================================================================
     RUNNING — a small worker keeps time when the tab is in the background
     ===================================================================== */
  let lastLog = now(), lastMin = '';
  function tick() {
    if (P.run) { if (P.phase === 'focus') accrue(P, 'pomo', P.endAt); if (inSync()) { const t = now(); if (t >= P.endAt) groupSync(false); } else if (now() >= P.endAt) phaseOver(); }
    if (TM.run) { accrue(TM, 'timer', TM.endAt); if (now() >= TM.endAt) timerOver(); } if (SW.run) accrue(SW, 'sw');
    if (now() - lastLog > 30000 && (P.run || TM.run || SW.run)) { lastLog = now(); [P, TM, SW].forEach((o) => { if (o.sess && !o.sess.closed) logSync(o.sess); }); save(); setTimeout(() => { if (!document.hidden && !$('#below').contains(document.activeElement)) renderBelow(); }, 90); }
    tickText();
  }
  function live() { const p = K.Env.phase(new Date()); return { phase: p, wx: WX }; }
  let WX = 'clear'; const backdrop = FB.Backdrop($('#bg'), live);
  const weather = () => K.Env.weather().then((w) => { if (w && w.kind !== WX) { WX = w.kind; backdrop.refresh(); if (S.snd.match) matchMix(); } }).catch(() => {});
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' }))); w.onmessage = tick; w.onerror = () => setInterval(tick, 250); } catch (e) { setInterval(tick, 250); }
  setInterval(() => { if (SW.run && S.tab === 'sw' && !document.hidden) tickText(); paint(); }, reduce ? 1000 : 60);
  setInterval(() => { weather(); const m = live().phase; if (m !== lastMin) { lastMin = m; backdrop.refresh(); applyBg(); } }, 5 * MIN);
  new ResizeObserver(() => stage.resize()).observe($('#stage')); addEventListener('pointermove', (e) => backdrop.tilt(e), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { [P, TM, SW].forEach((o) => { if (o.sess && !o.sess.closed) logSync(o.sess); }); save(); } else { wake(); tick(); } });
  addEventListener('pagehide', () => { [P, TM, SW].forEach((o) => { if (o.sess && !o.sess.closed) logSync(o.sess); }); save(); });
  addEventListener('hashchange', () => { const g = parseGroup(location.hash); if (g) askJoin(g); });
  K.Consent.onChange((v) => { if (v === 'all') save(); render(); });

  /* ---------- start ---------- */
  SND.set({ vol: S.snd.vol, avol: S.snd.avol, mix: S.snd.mix }); applyBg(); weather();
  if (S.snd.on) { const f = () => { ['pointerdown', 'keydown'].forEach((n) => removeEventListener(n, f, true)); SND.set({ on: S.snd.on }); }; ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, f, true)); }
  if (P.group) { if (P.group.sync) groupSync(true); checkClock(); } else if (!P.run && P.left === P.dur) { P.dur = P.left = durOf(P.phase); }
  render(); paint(); const g0 = parseGroup(location.hash); if (g0) askJoin(g0); K.Consent.banner('../cookies');
  if (/[?&]test\b/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__focus = { get S() { return S; }, act, tick, plan, linkOf, parseGroup, joinGroup, use, importFiles, groupSync, render, studyDays };
})();
