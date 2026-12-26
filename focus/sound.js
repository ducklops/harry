/* =========================================================================
   FOCUS — THE SOUNDSCAPE
   The same made-on-the-fly jungle as the home page (no recordings), with a
   slider for each part of it, plus the alarms and the timer sound effects.
   ========================================================================= */
(function (global) {
  'use strict';
  const RND = Math.random, rp = () => (RND() * 2 - 1) * 0.9;
  let AC = null, AMB, BUS, VERB, FXB, BEDS, NOISE, iv = null, on = false, hush = false, phase = 'day';
  let vol = 0.7, mix = { birds: 0.7, bugs: 0.4, rain: 0, river: 0.4 }, avol = 0.7;
  const PRESET = { home: { birds: 0.8, bugs: 0.4, rain: 0, river: 0.5 }, canopy: { birds: 1, bugs: 0.15, rain: 0, river: 0.15 }, floor: { birds: 0.05, bugs: 0.55, rain: 0, river: 0.15 }, plain: { birds: 0.3, bugs: 0.2, rain: 0, river: 0.4 } };

  function init() {
    if (AC) return; AC = new (global.AudioContext || global.webkitAudioContext)();
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.connect(AC.destination);
    AMB = AC.createGain(); AMB.gain.value = 0; AMB.connect(comp); FXB = AC.createGain(); FXB.gain.value = avol; FXB.connect(comp);
    const n = AC.sampleRate * 3.2, ir = AC.createBuffer(2, n, AC.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (RND() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    VERB = AC.createConvolver(); VERB.buffer = ir; const wet = AC.createGain(); wet.gain.value = 0.55; VERB.connect(wet).connect(AMB); BUS = AC.createGain(); BUS.connect(AMB);
    NOISE = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); const nd = NOISE.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = RND() * 2 - 1;
    const bed = (type, f0, q) => { const s = AC.createBufferSource(); s.buffer = NOISE; s.loop = true; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(BUS); s.start(0, RND() * 3); return g; };
    BEDS = { leaves: bed('bandpass', 750, 0.7), water: bed('lowpass', 420, 0.5), rain: bed('highpass', 1900, 0.5) };
  }
  function beds() { if (!AC) return; const t = AC.currentTime; BEDS.leaves.gain.setTargetAtTime(0.008 + mix.river * 0.012, t, 1.2); BEDS.water.gain.setTargetAtTime(mix.river * 0.06, t, 1.2); BEDS.rain.gain.setTargetAtTime(mix.rain * 0.085, t, 1.2); }
  function level() { if (!AC) return; const live = on && !hush; AMB.gain.cancelScheduledValues(AC.currentTime); AMB.gain.setTargetAtTime(live ? vol : 0, AC.currentTime, live ? 0.8 : 0.3); clearInterval(iv); if (live) iv = setInterval(plan, 250); }
  function out(pan, dist, v = 1) { const p = AC.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); const d = AC.createGain(), w = AC.createGain(); d.gain.value = (1 - dist * 0.7) * v; w.gain.value = (0.2 + dist * 0.6) * v; p.connect(d).connect(BUS); p.connect(w).connect(VERB); return p; }
  function env(g, t, a, peak, hold, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); }
  function osc(type, f, t, dur, to, peak, a = 0.01, rel = 0.05) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, peak, Math.max(0, dur - a - rel), rel); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.05); return o; }
  const now = (d = 0.05) => AC.currentTime + d;
  const V = {
    trill(o, t) { const b = 2600 + RND() * 1800, n = 6 + Math.floor(RND() * 10), sp = 0.045 + RND() * 0.03; for (let i = 0; i < n; i++) osc('sine', b + (i % 2 ? 260 : -180) + i * 14, t + i * sp, sp * 0.8, o, 0.045); },
    whistle(o, t) { const f0 = 1400 + RND() * 900; for (let i = 0; i < 2 + Math.floor(RND() * 2); i++) osc('sine', f0, t + i * 0.55, 0.38, o, 0.05, 0.04, 0.1).frequency.exponentialRampToValueAtTime(f0 * (1.3 + RND() * 0.25), t + i * 0.55 + 0.3); },
    cuckoo(o, t) { const f = 700 + RND() * 300; osc('triangle', f, t, 0.22, o, 0.045, 0.02, 0.08); osc('triangle', f * 0.8, t + 0.32, 0.3, o, 0.045, 0.02, 0.12); },
    warble(o, t) { const q = osc('sine', 2400, t, 0.9, o, 0.03, 0.05, 0.2); for (let i = 0; i < 12; i++) q.frequency.setValueAtTime(2000 + RND() * 1800, t + i * 0.07); },
    squawk(o, t, p = 0.06) { const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2; f.connect(o); osc('sawtooth', 900, t, 0.28, f, p, 0.01, 0.1).frequency.exponentialRampToValueAtTime(620, t + 0.28); },
    cicada(o, t) { const dur = 2 + RND() * 4, q = AC.createOscillator(), am = AC.createOscillator(), ag = AC.createGain(), g = AC.createGain(), eg = AC.createGain(); q.frequency.value = 4200 + RND() * 1600; am.type = 'square'; am.frequency.value = 35 + RND() * 30; ag.gain.value = 0.5; g.gain.value = 0.5; am.connect(ag).connect(g.gain); q.connect(g).connect(eg).connect(o); env(eg, t, dur * 0.4, 0.014, dur * 0.3, dur * 0.3); [q, am].forEach((x) => { x.start(t); x.stop(t + dur + 0.1); }); },
    cricket(o, t) { const f = 4300 + RND() * 900, n = 4 + Math.floor(RND() * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) osc('sine', f, t + i * 0.55 + k * 0.045, 0.028, o, 0.025, 0.004, 0.012); },
    frog(o, t, p = 0.045) { const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(o); for (let k = 0; k < 2; k++) osc('square', 190, t + k * 0.18, 0.12, lp, p, 0.01, 0.05).frequency.exponentialRampToValueAtTime(120, t + k * 0.18 + 0.12); },
    howler(o, t) { const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 3; bp.connect(o); const q = osc('sawtooth', 95, t, 2.2, bp, 0.08, 0.4, 0.8); q.frequency.linearRampToValueAtTime(150, t + 0.8); q.frequency.linearRampToValueAtTime(110, t + 2.1); },
    owl(o, t) { [0, 0.45, 0.7].forEach((d, i) => osc('sine', i ? 370 : 410, t + d, i ? 0.22 : 0.35, o, 0.05, 0.03, 0.12)); },
    drip(o, t) { osc('sine', 1600 + RND() * 1400, t, 0.06, o, 0.035, 0.003, 0.05).frequency.exponentialRampToValueAtTime(900, t + 0.06); }
  };
  const RATE = {
    birds: { day: { trill: 0.24, whistle: 0.14, cuckoo: 0.06, warble: 0.12, squawk: 0.05, howler: 0.012 }, night: { owl: 0.05 }, dusk: { trill: 0.09, whistle: 0.07, owl: 0.02, howler: 0.02 }, dawn: { trill: 0.42, whistle: 0.24, cuckoo: 0.1, warble: 0.2, howler: 0.03 } },
    bugs: { day: { cicada: 0.09, frog: 0.05, cricket: 0.04 }, night: { cricket: 0.4, frog: 0.2, cicada: 0.05 }, dusk: { cicada: 0.2, cricket: 0.2, frog: 0.1 } }
  };
  function plan() {
    if (!on || hush || document.hidden && !AC) return;
    const go = (set, k) => { if (k > 0.01) for (const v in set) if (RND() < set[v] * 0.25 * (0.3 + k)) V[v](out(rp(), 0.3 + RND() * 0.6, 0.25 + k), now()); };
    const p = phase === 'golden' ? 'day' : phase; go(RATE.birds[p] || RATE.birds.day, mix.birds); go(RATE.bugs[p] || RATE.bugs.day, mix.bugs); go({ drip: 2.6 }, mix.rain);
  }
  function thump(dur, f0, type, peak, t = now(0.01), to = FXB) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = type; f.frequency.value = f0; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(to); s.start(t, RND() * 2); s.stop(t + dur + 0.05); }
  const slide = (type, a, b, t, d, p) => osc(type, a, t, d, FXB, p, 0.008, d * 0.6).frequency.exponentialRampToValueAtTime(b, t + d);
  const bar = (f, t, p = 0.3) => { osc('sine', f, t, 0.7, FXB, p, 0.004, 0.65); osc('sine', f * 3.9, t, 0.16, FXB, p * 0.25, 0.003, 0.14); };
  const ALARM = {
    chime: ['Wooden chime', (t) => { [523, 659, 784, 1047].forEach((f, i) => bar(f, t + i * 0.16)); return 1.5; }],
    toucan: ['Toucan calls', (t) => { for (let k = 0; k < 4; k++) V.squawk(FXB, t + k * 0.24, 0.34); return 1.6; }],
    frogs: ['Frog chorus', (t) => { for (let k = 0; k < 4; k++) { V.frog(FXB, t + k * 0.42, 0.34); osc('sine', 620 + k * 60, t + 0.2 + k * 0.42, 0.12, FXB, 0.16, 0.01, 0.08); } return 2; }],
    elephant: ['Elephant trumpet', (t) => { const f = AC.createBiquadFilter(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2; env(g, t, 0.08, 0.7, 0.7, 0.35); f.connect(g).connect(FXB); l.frequency.value = 22; lg.gain.value = 18; l.connect(lg); [['sawtooth', 330], ['square', 335]].forEach(([ty, q]) => { const o = AC.createOscillator(); o.type = ty; o.frequency.setValueAtTime(q, t); o.frequency.linearRampToValueAtTime(q + 290, t + 0.25); o.frequency.linearRampToValueAtTime(q + 210, t + 0.9); lg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + 1.2); }); l.start(t); l.stop(t + 1.2); return 1.9; }],
    none: ['No sound', () => 0]
  };
  function alarm(kind, times = 2) { if (!ALARM[kind] || kind === 'none') return; init(); AC.resume(); let t = now(); for (let i = 0; i < times; i++) t += ALARM[kind][1](t); }
  function sfx(kind) {
    if (!AC || AC.state !== 'running' || hush) return; const t = now(0.01);
    if (kind === 'chomp') { thump(0.12, 1400, 'lowpass', 0.7, t); slide('square', 160, 40, t, 0.15, 0.35); thump(0.1, 1000, 'lowpass', 0.5, t + 0.16); }
    if (kind === 'boing') { slide('sine', 180, 620, t, 0.22, 0.35); slide('sine', 560, 240, t + 0.22, 0.25, 0.25); }
    if (kind === 'win') [659, 784, 988, 1319].forEach((f, i) => bar(f, t + i * 0.1, 0.16));
    if (kind === 'drip') slide('sine', 1500 + RND() * 300, 820, t, 0.07, 0.1);
    if (kind === 'go') { bar(784, t, 0.16); bar(1047, t + 0.1, 0.16); } if (kind === 'stop') { bar(784, t, 0.12); bar(587, t + 0.1, 0.12); } if (kind === 'lap') bar(1175, t, 0.14);
  }
  global.FocusSound = {
    PRESET, ALARM, alarm, sfx,
    wake() { init(); if (AC.state !== 'running') AC.resume(); },
    get running() { return !!AC && AC.state === 'running'; },
    set(o) { if ('vol' in o) vol = o.vol; if (o.mix) mix = Object.assign({}, o.mix); if ('avol' in o) { avol = o.avol; if (FXB) FXB.gain.value = avol; } if (o.phase) phase = o.phase; if ('hush' in o) hush = o.hush; if ('on' in o) { on = o.on; if (on) { init(); AC.resume(); } } beds(); level(); }
  };
})(window);
