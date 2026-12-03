/* =========================================================================
   Daily puzzles: shared core for Sloth Scramble (crosswords) and Vocab Vine
   Used by sloth/index.html, vocab/index.html, the console desks, and Node build scripts.
     • the London date, and each puzzle's number (#1 = launch day, +1 a day)
     • light encoding so answers aren't readable at a glance in the repository
     • crossword numbering, checks and the plain-text format for top-ups
     • Vocab Vine checks, word-ladder rules and its plain-text format
   ========================================================================= */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P; else root.Puzzles = P;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------- days (London time) ---------------- */
  const londonDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s + 'T12:00:00Z'));
  const prettyDay = (iso, long) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' } : { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

  /** launch days: puzzle #1 */
  const START = { sloth: '2026-12-03', vocab: '2026-12-03' };
  const numberOf = (game, iso) => dayDiff(START[game], iso) + 1;
  const isoOf = (game, n) => addDays(START[game], n - 1);

  /* ---------------- encoding ("HPZ1:" + base64 of JSON XOR'd with a key stream) ---------------- */
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(arr, R) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const MAGIC = 'HPZ1:', KEY = 'daily-puzzles/harryh.xyz';
  const hasBuf = typeof Buffer !== 'undefined' && typeof window === 'undefined';
  function xor(bytes) { const R = rng(hash(KEY)), out = new Uint8Array(bytes.length); for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ ((R() * 256) | 0); return out; }
  function toB64(bytes) { if (hasBuf) return Buffer.from(bytes).toString('base64'); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function fromB64(b64) { b64 = b64.replace(/\s+/g, ''); if (hasBuf) return new Uint8Array(Buffer.from(b64, 'base64')); const s = atob(b64), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  function encode(obj) { const s = toB64(xor(new TextEncoder().encode(JSON.stringify(obj)))); return MAGIC + '\n' + s.replace(/(.{100})/g, '$1\n') + '\n'; }
  function decode(str) {
    str = String(str || '').trim();
    if (str[0] === '{') return JSON.parse(str);
    if (!str.startsWith(MAGIC)) throw new Error('Not a puzzle file');
    return JSON.parse(new TextDecoder().decode(xor(fromB64(str.slice(MAGIC.length)))));
  }

  /* ---------------- answers ---------------- */
  const letters = (s) => String(s || '').toUpperCase().normalize('NFKD').replace(/[^A-Z]/g, '');
  /** forgiving equality for typed answers: case, accents, spaces and hyphens ignored */
  const same = (a, b) => letters(a) === letters(b);

  /* =========================================================================
     CROSSWORDS
     A puzzle: { grid: ["#....", ...], clues: { "1a": "Clue (5)", "2d": "…" }, cryptic: ["5a"] }
     Numbering is worked out from the grid, so clues are keyed by number + a/d.
     ========================================================================= */
  function cwSlots(grid) {
    const n = grid.length, m = grid[0].length, W = (r, c) => r >= 0 && c >= 0 && r < n && c < m && grid[r][c] !== '#';
    const out = []; let num = 0; const numAt = {};
    for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) {
      if (!W(r, c)) continue;
      const a = !W(r, c - 1) && W(r, c + 1) && W(r, c + 2), d = !W(r - 1, c) && W(r + 1, c) && W(r + 2, c);
      if (!a && !d) continue;
      num++; numAt[r + ',' + c] = num;
      if (a) { const cells = []; for (let k = c; W(r, k); k++) cells.push([r, k]); out.push({ key: num + 'a', n: num, dir: 'a', r, c, cells, ans: cells.map(([y, x]) => grid[y][x]).join('') }); }
      if (d) { const cells = []; for (let k = r; W(k, c); k++) cells.push([k, c]); out.push({ key: num + 'd', n: num, dir: 'd', r, c, cells, ans: cells.map(([y, x]) => grid[y][x]).join('') }); }
    }
    return { slots: out, numAt };
  }
  /** "(5)" or "(3,4)" from an answer with optional word breaks given as "SLOTH|BEAR" */
  const enumOf = (len, breaks) => '(' + (breaks || [len]).join(',') + ')';
  /** quality checks for one crossword: returns a list of warnings */
  function cwCheck(p, label = '') {
    const W = [], g = p.grid || [];
    if (!g.length || g.some((row) => row.length !== g.length)) { W.push(label + 'grid must be square'); return W; }
    const { slots } = cwSlots(g), seen = new Set();
    g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '#' && !/[A-Z]/.test(ch)) W.push(`${label}row ${r + 1} col ${c + 1}: empty or not a letter`); }));
    slots.forEach((s) => {
      const cl = (p.clues || {})[s.key];
      if (!cl || !String(cl).trim()) W.push(`${label}${s.n} ${s.dir === 'a' ? 'across' : 'down'} (${s.ans}): no clue`);
      if (seen.has(s.ans)) W.push(`${label}${s.ans} appears twice`); seen.add(s.ans);
      if (cl && new RegExp('\\b' + s.ans + '\\b', 'i').test(cl)) W.push(`${label}${s.key}: the clue contains its own answer`);
    });
    Object.keys(p.clues || {}).forEach((k) => { if (!slots.find((s) => s.key === k)) W.push(`${label}clue ${k} has no slot in the grid`); });
    // every letter in a slot of 3+ (unchecked letters are fine in the large grid)
    g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '#' && !slots.some((s) => s.cells.some(([y, x]) => y === r && x === c))) W.push(`${label}row ${r + 1} col ${c + 1} isn't in any answer`); }));
    return W;
  }
  /** answers a day uses (for the no-repeats rule) */
  const cwAnswers = (day) => ['mini', 'large'].flatMap((k) => (day[k] ? cwSlots(day[k].grid).slots.map((s) => s.ans) : []));

  /** plain text for one crossword (used by the console's top-up pack and import) */
  function cwText(iso, kind, p) {
    const L = [`## ${kind} ${iso}`];
    p.grid.forEach((row) => L.push('  ' + row));
    const { slots } = cwSlots(p.grid);
    ['a', 'd'].forEach((d) => slots.filter((s) => s.dir === d).forEach((s) => L.push(`${s.key} ${s.ans} | ${(p.cryptic || []).includes(s.key) ? '* ' : ''}${(p.clues || {})[s.key] || ''}`)));
    return L.join('\n');
  }
  /** reads "## mini 2027-01-01" / "## large …" blocks back → { iso: { mini, large } } */
  function cwParse(text) {
    const out = {}, errors = []; let cur = null;
    String(text).split(/\r?\n/).forEach((line) => {
      const h = line.match(/^##\s*(mini|large)\s+(\d{4}-\d{2}-\d{2})/i);
      if (h) { cur = { kind: h[1].toLowerCase(), iso: h[2], grid: [], clues: {}, cryptic: [] }; (out[cur.iso] = out[cur.iso] || {})[cur.kind] = cur; return; }
      if (!cur || /^\s*(#|>|-|$)/.test(line) && !/^\s+[A-Z#]+\s*$/.test(line)) return;
      const g = line.match(/^\s+([A-Za-z#]{5,15})\s*$/); if (g) { cur.grid.push(g[1].toUpperCase()); return; }
      const c = line.match(/^\s*(\d+[ad])\s+([A-Za-z]+)?\s*\|\s*(\*\s*)?(.+)$/); if (c) { cur.clues[c[1]] = c[4].trim(); if (c[3]) cur.cryptic.push(c[1]); if (c[2]) (cur.said = cur.said || {})[c[1]] = c[2].toUpperCase(); return; }
      errors.push('Not understood: ' + line.slice(0, 80));
    });
    Object.entries(out).forEach(([iso, d]) => Object.values(d).forEach((p) => {
      // the answer written beside each clue must match what the grid spells
      if (p.said && p.grid.length) { const { slots } = cwSlots(p.grid); Object.entries(p.said).forEach(([k, a]) => { const s = slots.find((x) => x.key === k); if (!s) errors.push(`${iso} ${p.kind}: clue ${k} has no slot in the grid`); else if (s.ans !== a) errors.push(`${iso} ${p.kind} ${k}: the grid spells ${s.ans}, not ${a}`); }); }
      delete p.kind; delete p.iso; delete p.said;
    }));
    return { days: out, errors };
  }

  /* =========================================================================
     VOCAB VINE
     A day: { climb: [{ w, d, alt? }] ×12 (definition → type the word; first letter + length shown),
              ladder: { from, to, par, path: [..] },
              meanings: [{ w, m, x: [wrong, wrong, wrong] }] ×10 }
     ========================================================================= */
  /** one-letter-change step check */
  const oneStep = (a, b) => { a = letters(a); b = letters(b); if (a.length !== b.length || a === b) return false; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d === 1; };
  function vvCheck(day, words) {
    const W = [];
    if (!day) return ['empty day'];
    const climb = day.climb || [], mean = day.meanings || [], lad = day.ladder;
    if (climb.length < 10) W.push(`definition climb has ${climb.length} leaves (expect 12)`);
    climb.forEach((x, i) => { if (!x.w || !x.d) W.push(`climb ${i + 1}: needs a word and a definition`); else if (new RegExp('\\b' + x.w + '\\b', 'i').test(x.d)) W.push(`climb ${i + 1}: the definition contains the word`); });
    if (mean.length < 8) W.push(`meanings has ${mean.length} words (expect 10)`);
    mean.forEach((x, i) => { if (!x.w || !x.m || (x.x || []).length < 3) W.push(`meaning ${i + 1}: needs a word, its meaning and 3 wrong meanings`); });
    if (!lad || !lad.from || !lad.to) W.push('word ladder missing');
    else {
      const p = [lad.from].concat(lad.path || [], [lad.to]);
      for (let i = 1; i < p.length; i++) if (!oneStep(p[i - 1], p[i])) W.push(`ladder: ${p[i - 1]} → ${p[i]} isn't a one-letter change`);
      if (words) p.forEach((w) => { if (!words.has(letters(w))) W.push(`ladder: ${w} isn't in the word list`); });
      if (lad.par && lad.par !== p.length - 1) W.push(`ladder: par is ${lad.par} but the sample path takes ${p.length - 1}`);
    }
    return W;
  }
  const vvAnswers = (day) => [].concat((day.climb || []).map((x) => letters(x.w)), (day.meanings || []).map((x) => letters(x.w)), day.ladder ? [letters(day.ladder.from) + '>' + letters(day.ladder.to)] : []);
  function vvText(iso, d) {
    const L = [`## vocab ${iso}`];
    (d.climb || []).forEach((x) => L.push(`climb | ${x.w}${x.alt && x.alt.length ? '{' + x.alt.join(';') + '}' : ''} | ${x.d}`));
    if (d.ladder) L.push(`ladder | ${[d.ladder.from].concat(d.ladder.path || [], [d.ladder.to]).join(' > ')}`);
    (d.meanings || []).forEach((x) => L.push(`meaning | ${x.w} | ${x.m} | ${(x.x || []).join(' | ')}`));
    return L.join('\n');
  }
  function vvParse(text) {
    const out = {}, errors = []; let cur = null;
    String(text).split(/\r?\n/).forEach((line) => {
      const h = line.match(/^##\s*vocab\s+(\d{4}-\d{2}-\d{2})/i);
      if (h) { cur = out[h[1]] = { climb: [], meanings: [] }; return; }
      if (!cur || /^\s*(#|>|$)/.test(line)) return;
      const p = line.split('|').map((x) => x.trim());
      if (p[0] === 'climb' && p.length >= 3) { const m = p[1].match(/^([^{]+)(?:\{([^}]*)\})?$/); const x = { w: m[1].trim().toLowerCase(), d: p.slice(2).join(' | ') }; if (m[2]) x.alt = m[2].split(';').map((s) => s.trim()).filter(Boolean); cur.climb.push(x); }
      else if (p[0] === 'ladder' && p[1]) { const w = p[1].split('>').map((s) => s.trim().toLowerCase()).filter(Boolean); cur.ladder = { from: w[0], to: w[w.length - 1], path: w.slice(1, -1), par: w.length - 1 }; }
      else if (p[0] === 'meaning' && p.length >= 6) cur.meanings.push({ w: p[1].toLowerCase(), m: p[2], x: p.slice(3, 6) });
      else errors.push('Not understood: ' + line.slice(0, 80));
    });
    return { days: out, errors };
  }

  /* ---------------- results, sharing ---------------- */
  const b64url = (s) => toB64(new TextEncoder().encode(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = (s) => new TextDecoder().decode(fromB64(s.replace(/-/g, '+').replace(/_/g, '/')));
  const packResult = (r) => b64url(JSON.stringify(r));
  function unpackResult(s) { const r = JSON.parse(unb64url(s)); if (!r || !isISO(r.iso)) throw new Error('bad'); return r; }
  const clock = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

  return {
    londonDay, addDays, dayDiff, isISO, prettyDay, START, numberOf, isoOf, rng, hash, shuffle, encode, decode, letters, same,
    cwSlots, enumOf, cwCheck, cwAnswers, cwText, cwParse, oneStep, vvCheck, vvAnswers, vvText, vvParse, packResult, unpackResult, clock
  };
});
