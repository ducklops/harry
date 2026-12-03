/* =========================================================================
   Daily puzzles desk (console): Sloth Scramble crosswords + Vocab Vine
   • a calendar of every built day; read, edit and check any day
   • play-test a draft (nothing saved), then Save to GitHub
   • top-up pack: a readable file with everything used so far plus a ready
     request for Claude; Import reads Claude's reply straight back in
   Uses the console's own GitHub sign-in through window.HarryConsole.
   ========================================================================= */
(function () {
  'use strict';
  const K = JungleKit, Z = Puzzles, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], E = K.esc;
  const HC = () => window.HarryConsole, TODAY = Z.londonDay();
  const GAMES = {
    sloth: { name: 'Sloth Scramble', dir: 'sloth/data/', icon: '🦥', noRepeat: 365 },
    vocab: { name: 'Vocab Vine', dir: 'vocab/data/', icon: '🌿', noRepeat: 365 }
  };
  let G = 'sloth', MAN = {}, DAYS = { sloth: {}, vocab: {} }, DIRTY = { sloth: new Set(), vocab: new Set() }, MANDIRTY = { sloth: false, vocab: false }, CUR = null, MONTH = null, WORDS = null;
  const say = (t, k = '') => { const m = $('#ddkMsg'); m.textContent = t; m.className = 'msg ' + k; };
  const dirty = () => DIRTY.sloth.size || DIRTY.vocab.size || MANDIRTY.sloth || MANDIRTY.vocab;
  function markDirty() {
    $('#ddkBar').classList.toggle('dirty', !!dirty());
    const n = DIRTY.sloth.size + DIRTY.vocab.size;
    $('#ddkUnsaved').textContent = dirty() ? `Not saved yet: ${n} day${n === 1 ? '' : 's'}` : 'Everything is saved';
  }
  addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- loading ---------- */
  async function loadMan(g) {
    if (MAN[g]) return MAN[g];
    const t = await HC().readFile(GAMES[g].dir + 'index.json');
    if (!t) throw new Error(`The ${GAMES[g].name} files aren't in this repository yet. Upload the ${g} folder first.`);
    MAN[g] = JSON.parse(t); MAN[g].days = MAN[g].days || {}; return MAN[g];
  }
  async function getDay(g, iso) {
    if (DAYS[g][iso]) return DAYS[g][iso];
    const t = await HC().readFile(GAMES[g].dir + 'days/' + iso + '.hpz'); if (!t) throw new Error('No file for ' + iso);
    DAYS[g][iso] = Z.decode(t); return DAYS[g][iso];
  }
  async function loadAllDays(g) { for (const iso of Object.keys(MAN[g].days)) await getDay(g, iso); }
  async function ladderWords() {
    if (WORDS) return WORDS;
    try { const o = JSON.parse(await HC().readFile('vocab/data/ladder-words.json')); WORDS = new Set(); Object.entries(o).forEach(([L, s]) => { for (let i = 0; i < s.length; i += +L) WORDS.add(s.slice(i, i + +L).toUpperCase()); }); } catch (e) { WORDS = null; }
    return WORDS;
  }
  const built = () => Object.keys(MAN[G].days).sort();
  const last = () => built().pop() || Z.addDays(TODAY, -1);

  /* ---------- overview + calendar ---------- */
  function overview() {
    const l = last(), ahead = Math.max(0, Z.dayDiff(TODAY, l));
    $('#ddkStatus').innerHTML = `<div class="td-stats">
      <div><b>${ahead}</b><span>days built ahead<br>(to ${E(Z.prettyDay(l, true))})</span></div>
      <div><b>#${Z.numberOf(G, TODAY)}</b><span>today's number<br>(#1 was ${E(Z.prettyDay(Z.START[G], true))})</span></div>
      <div><b>${built().length}</b><span>days built in all</span></div></div>
      ${ahead < 14 ? `<p class="msg err">Only ${ahead} days are built ahead. Download the top-up pack, ask Claude for more, then Import the reply.</p>` : ''}
      <p class="hint">No answer is reused within ${GAMES[G].noRepeat} days.</p>`;
  }
  function calendar() {
    const days = built(); if (!days.length) { $('#ddkCal').innerHTML = '<div class="empty">No days built yet.</div>'; return; }
    const months = [...new Set(days.map((d) => d.slice(0, 7)))];
    if (!MONTH || !months.includes(MONTH)) MONTH = months.includes(TODAY.slice(0, 7)) ? TODAY.slice(0, 7) : months[0];
    const mi = months.indexOf(MONTH), first = MONTH + '-01', lead = (new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7, dim = new Date(Date.UTC(+MONTH.slice(0, 4), +MONTH.slice(5, 7), 0)).getUTCDate();
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let d = 1; d <= dim; d++) {
      const iso = MONTH + '-' + String(d).padStart(2, '0');
      if (!MAN[G].days[iso]) { cells += `<span class="td-day off">${d}</span>`; continue; }
      const cls = ['td-day', iso === TODAY ? 'today' : '', iso < TODAY ? 'past' : '', iso === CUR ? 'on' : '', DIRTY[G].has(iso) ? 'edited' : ''].join(' ');
      cells += `<button class="${cls}" data-iso="${iso}" title="${E(Z.prettyDay(iso, true))}">${d}<i style="font-size:11px">#${Z.numberOf(G, iso)}</i></button>`;
    }
    $('#ddkCal').innerHTML = `<div class="td-cal-head"><button class="btn sm" id="ddkPrev" ${mi <= 0 ? 'disabled' : ''}>◂</button><b>${new Date(first + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b><button class="btn sm" id="ddkNext" ${mi >= months.length - 1 ? 'disabled' : ''}>▸</button></div>
      <div class="td-cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<span class="td-dow">${x}</span>`).join('')}${cells}</div>`;
    $('#ddkPrev').addEventListener('click', () => { MONTH = months[mi - 1]; calendar(); });
    $('#ddkNext').addEventListener('click', () => { MONTH = months[mi + 1]; calendar(); });
    $$('#ddkCal .td-day[data-iso]').forEach((b) => b.addEventListener('click', () => openDay(b.dataset.iso)));
  }

  /* ---------- the day editors ---------- */
  async function openDay(iso) {
    CUR = iso; calendar();
    let d; try { d = await getDay(G, iso); } catch (e) { say(e.message, 'err'); return; }
    const box = $('#ddkDay'); box.hidden = false;
    box.innerHTML = `<h3>${GAMES[G].icon} ${E(GAMES[G].name)} #${Z.numberOf(G, iso)} · ${E(Z.prettyDay(iso, true))}</h3><div id="ddkWarn"></div>` + (G === 'sloth' ? slothForm(d) : vocabForm(d)) +
      `<div class="td-tools"><button class="btn" id="ddkTest">▶ Play-test this draft</button><button class="btn" id="ddkRecheck">✓ Check</button></div>`;
    $$('#ddkDay [data-p]').forEach((el) => el.addEventListener('input', () => { write(d, el); DIRTY[G].add(iso); markDirty(); calendar(); }));
    $$('#ddkDay [data-cry]').forEach((el) => el.addEventListener('change', () => { const [kind, key] = el.dataset.cry.split('|'), p = d[kind]; p.cryptic = (p.cryptic || []).filter((k) => k !== key); if (el.checked) p.cryptic.push(key); DIRTY[G].add(iso); markDirty(); }));
    $('#ddkTest').addEventListener('click', () => playTest(iso, d));
    $('#ddkRecheck').addEventListener('click', () => warn(d));
    warn(d); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function slothForm(d) {
    return ['mini', 'large'].map((kind) => {
      const p = d[kind], { slots } = Z.cwSlots(p.grid);
      return `<div class="td-q"><div class="td-qh"><b>${kind === 'mini' ? 'Mini 5×5' : 'Large 13×13'}</b><span>${slots.length} clues · tick 🦥 for a cryptic clue</span></div>
        <pre class="ddk-grid">${E(p.grid.join('\n'))}</pre>
        ${['a', 'd'].map((dir) => `<h4 style="margin:6px 0 0">${dir === 'a' ? 'Across' : 'Down'}</h4>` + slots.filter((s) => s.dir === dir).map((s) => `<div class="ddk-clue"><span class="ddk-ans">${s.key} · <b>${E(s.ans)}</b></span>
          <input type="text" data-p="${kind}.clues.${s.key}" value="${E((p.clues || {})[s.key] || '')}" aria-label="Clue ${s.key}">
          <label class="check" title="Cryptic clue"><input type="checkbox" data-cry="${kind}|${s.key}" ${(p.cryptic || []).includes(s.key) ? 'checked' : ''}> 🦥</label></div>`).join('')).join('')}</div>`;
    }).join('') + '<p class="hint">To change a grid itself, ask Claude for a replacement day in the top-up format and Import it (it replaces the day).</p>';
  }
  function vocabForm(d) {
    const climb = (d.climb || []).map((x, i) => `<div class="ddk-clue ddk-leaf"><span class="ddk-ans">leaf ${i + 1}</span><input type="text" data-p="climb.${i}.w" value="${E(x.w)}" aria-label="Word"><input type="text" data-p="climb.${i}.d" value="${E(x.d)}" aria-label="Definition"></div>`).join('');
    const L = d.ladder || { from: '', to: '', path: [] };
    const mean = (d.meanings || []).map((x, i) => `<div class="td-q" style="margin:6px 0"><div class="td-grid"><label>Rare word<input type="text" data-p="meanings.${i}.w" value="${E(x.w)}"></label><label>Meaning<input type="text" data-p="meanings.${i}.m" value="${E(x.m)}"></label></div>
      <div class="td-grid">${[0, 1, 2].map((k) => `<label>Wrong meaning ${k + 1}<input type="text" data-p="meanings.${i}.x.${k}" value="${E((x.x || [])[k] || '')}"></label>`).join('')}</div></div>`).join('');
    return `<div class="td-q"><div class="td-qh"><b>🌿 The Climb</b><span>12 leaves, easy → hard; the game shows the first letter and length</span></div>${climb}</div>
      <div class="td-q"><div class="td-qh"><b>🪜 Leaf Ladder</b><span>one letter at a time; par = steps in the sample route</span></div>
        <label>Route, start to goal (spaces or > between)<input type="text" data-p="ladder.route" value="${E([L.from].concat(L.path || [], [L.to]).join(' > '))}"></label></div>
      <div class="td-q"><div class="td-qh"><b>🦜 Rare Roots</b><span>10 words, one right meaning and three wrong ones</span></div>${mean}</div>`;
  }
  function write(d, el) {
    const p = el.dataset.p, v = el.value;
    if (p === 'ladder.route') { const w = v.split(/[\s>→,]+/).map((x) => x.trim().toLowerCase()).filter(Boolean); d.ladder = { from: w[0] || '', to: w[w.length - 1] || '', path: w.slice(1, -1), par: Math.max(1, w.length - 1) }; return; }
    const ks = p.split('.'), lastK = ks.pop(), t = ks.reduce((x, k) => (x[k] == null ? (x[k] = /^\d+$/.test(k) ? [] : {}) : x[k]), d); t[lastK] = v;
  }
  async function warn(d) {
    const w = G === 'sloth' ? ['mini', 'large'].flatMap((k) => Z.cwCheck(d[k], k + ': ')) : Z.vvCheck(d, await ladderWords());
    // repeats within the no-repeat window
    const mine = new Set(G === 'sloth' ? Z.cwAnswers(d) : Z.vvAnswers(d));
    Object.entries(DAYS[G]).forEach(([iso, o]) => { if (iso === d.iso || Math.abs(Z.dayDiff(iso, d.iso)) > GAMES[G].noRepeat) return; (G === 'sloth' ? Z.cwAnswers(o) : Z.vvAnswers(o)).forEach((a) => { if (mine.has(a)) w.push(`${a} was also used on ${iso}`); }); });
    $('#ddkWarn').innerHTML = w.length ? `<p class="msg err">${w.map(E).join('<br>')}</p>` : '<p class="msg ok">All checks pass.</p>';
  }
  function playTest(iso, d) {
    try { localStorage.setItem(`harry-${G}-qc`, JSON.stringify({ iso, day: d })); } catch (e) { say('Couldn\'t store the draft for the play-test.', 'err'); return; }
    open(`${G}/?qc=${iso}`, '_blank', 'noopener');
  }

  /* ---------- top-up pack ---------- */
  async function downloadPack() {
    say('Reading every day for the pack…'); await loadAllDays(G);
    const L = [], from = Z.addDays(last(), 1), want = 28;
    const all = Object.entries(DAYS[G]).sort(([a], [b]) => (a < b ? -1 : 1));
    if (G === 'sloth') {
      L.push(`# SLOTH SCRAMBLE · top-up pack · ${TODAY}`, '#', '# How to use: paste this whole file into a chat with Claude and send it. Copy the reply into the console:',
        '# Daily puzzles desk → Sloth Scramble → Import. It checks everything and skips days that already exist.', '#',
        '> Please make ' + want + ' new days of Sloth Scramble, a daily British crossword, starting on ' + from + ' (one mini and one large per day).',
        '> If you can run code: the site repo has .github/scripts/sloth-grids.py, which fills valid grids from real, common words',
        '> (pip install wordfreq english-words; npm pack word-list and wordnet-db). Pass the used answers below with --used, and',
        '> --from ' + from + '. Then write every clue yourself and check each one against its answer.',
        '> Rules:',
        '>  • mini: 5×5 with a block or two in the corners, every letter checked, straight, friendly clues (about 2 minutes)',
        '>  • large: 13×13 British blocked grid, 180° symmetric, words 3–11 letters, about half the letters checked',
        '>  • clues: mostly definitions with misdirection, some UK general knowledge, a few playful ones ending in "?"',
        '>  • about 5–7 clues per large grid are easy cryptics (anagram, hidden word, reversal, homophone, double definition,',
        '>    simple charade). Mark them with "* " at the start. Each must have a fair definition at one end and sound wordplay.',
        '>  • no names of private people, nothing gory, sexual, drug-related, political or upsetting; British spelling',
        '>  • never use an answer listed under ALREADY USED, and never repeat an answer within your batch',
        '> Reply with ONLY blocks in exactly this format (clue lines are "key ANSWER | clue"; the answer is checked against the grid):',
        '>   ## mini 2027-01-01', '>     #SLOT', '>     .....  (5 rows of letters and # for blocks)', '>   1a MUCH | A great deal', '>   1d MASS | Weight, to a physicist', '>   ## large 2027-01-01', '>     (13 rows)', '>   9a RIM | * Edge partly in prime position', '#');
      L.push('# ─────────── LAST TWO DAYS, AS AN EXAMPLE ───────────');
      all.slice(-2).forEach(([iso, d]) => { L.push(Z.cwText(iso, 'mini', d.mini), Z.cwText(iso, 'large', d.large), '#'); });
      L.push('# ─────────── ALREADY USED (answer · date) ───────────');
      const used = []; all.forEach(([iso, d]) => Z.cwAnswers(d).forEach((a) => used.push(`# ${a} · ${iso}`)));
      L.push(...used.sort());
    } else {
      L.push(`# VOCAB VINE · top-up pack · ${TODAY}`, '#', '# How to use: paste this whole file into a chat with Claude and send it. Copy the reply into the console:',
        '# Daily puzzles desk → Vocab Vine → Import. It checks everything and skips days that already exist.', '#',
        '> Please make ' + want + ' new days of Vocab Vine, three daily word games, starting on ' + from + '.',
        '>  • climb: 12 lines per day, easy everyday words at leaf 1 rising to hard vocabulary at leaf 12. A short definition each;',
        '>    the player sees the first letter and the length, so make each definition point to one word only. Single words only.',
        '>  • ladder: a word ladder of 4 or 5 letters, start > steps > goal, 4–7 steps, every step a common real word, one letter',
        '>    changed each time. Nature or jungle words are lovely for the ends (seed > … > tree).',
        '>  • meaning: 10 genuinely rare, real dictionary words per day with an accurate short meaning and three wrong meanings that',
        '>    are plausible but clearly wrong (never a near-synonym of the right one).',
        '>  • British spelling; nothing rude, gory or upsetting; never reuse a word from ALREADY USED; check every fact.',
        '> Reply with ONLY blocks in exactly this format:', '>   ## vocab 2027-01-01', '>   climb | garden | A plot of ground where flowers or vegetables are grown',
        '>   ladder | seed > feed > fled > flee > free > tree', '>   meaning | petrichor | The earthy smell when rain falls on dry ground | A fear of heights | A type of bread | A Greek sea god', '#');
      L.push('# ─────────── LAST DAY, AS AN EXAMPLE ───────────'); all.slice(-1).forEach(([iso, d]) => L.push(Z.vvText(iso, d)));
      L.push('#', '# ─────────── ALREADY USED (word · date) ───────────');
      const used = []; all.forEach(([iso, d]) => Z.vvAnswers(d).forEach((a) => used.push(`# ${a.toLowerCase()} · ${iso}`)));
      L.push(...used.sort());
    }
    const blob = new Blob([L.join('\n') + '\n'], { type: 'text/plain' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${G}-top-up-${TODAY}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say('Downloaded. Paste it into a chat with Claude, then Import the reply.', 'ok');
  }

  /* ---------- import ---------- */
  function importParse() {
    const txt = $('#ddkImportText').value, r = G === 'sloth' ? Z.cwParse(txt) : Z.vvParse(txt), out = [], errs = r.errors.slice();
    Object.entries(r.days).sort().forEach(([iso, d]) => {
      if (G === 'sloth') {
        if (!d.mini || !d.large) { errs.push(`${iso}: needs both a mini and a large`); return; }
        const day = { iso, n: Z.numberOf('sloth', iso), mini: d.mini, large: d.large }, w = ['mini', 'large'].flatMap((k) => Z.cwCheck(day[k], `${iso} ${k}: `));
        // the answer written beside each clue must match the grid
        out.push({ iso, day, w, exists: !!MAN.sloth.days[iso] });
      } else {
        const day = Object.assign({ iso, n: Z.numberOf('vocab', iso) }, d), w = Z.vvCheck(day, WORDS);
        out.push({ iso, day, w, exists: !!MAN.vocab.days[iso] });
      }
    });
    $('#ddkImportPrev').innerHTML = `<p>${out.length} day${out.length === 1 ? '' : 's'} found${out.filter((x) => x.exists).length ? ` (${out.filter((x) => x.exists).length} already built: tick below to replace them)` : ''}.</p>` +
      (errs.length ? `<p class="msg err">${errs.slice(0, 20).map(E).join('<br>')}</p>` : '') +
      out.map((x) => `<div>${x.exists ? '⚠️' : '✓'} ${x.iso}${x.w.length ? ` · <span style="color:#ff8a7a">${x.w.length} warning${x.w.length === 1 ? '' : 's'}: ${E(x.w.slice(0, 3).join('; '))}</span>` : ''}</div>`).join('');
    return out;
  }
  async function importGo() {
    await loadAllDays(G);
    const list = importParse(), replace = $('#ddkReplace').checked; let n = 0, skipped = 0;
    list.forEach((x) => { if (x.exists && !replace) { skipped++; return; } DAYS[G][x.iso] = x.day; MAN[G].days[x.iso] = x.day.n; DIRTY[G].add(x.iso); n++; });
    MANDIRTY[G] = n > 0; markDirty(); overview(); calendar(); $('#ddkImport').close();
    say(`Added ${n} day${n === 1 ? '' : 's'}${skipped ? `, skipped ${skipped} already built` : ''}. Check a few, then press Save.`, 'ok');
  }

  /* ---------- saving ---------- */
  async function saveAll() {
    if (!dirty()) return;
    const btn = $('#ddkSave'); btn.disabled = true; say('Saving to GitHub…');
    try {
      const files = [];
      for (const g of ['sloth', 'vocab']) {
        for (const iso of DIRTY[g]) files.push({ path: GAMES[g].dir + 'days/' + iso + '.hpz', b64: HC().b64utf8(Z.encode(DAYS[g][iso])) });
        if (DIRTY[g].size || MANDIRTY[g]) { MAN[g].updated = TODAY; files.push({ path: GAMES[g].dir + 'index.json', b64: HC().b64utf8(JSON.stringify(MAN[g], null, 1) + '\n') }); }
      }
      await HC().commit(files, [], 'Daily puzzles: update from the console');
      DIRTY = { sloth: new Set(), vocab: new Set() }; MANDIRTY = { sloth: false, vocab: false }; markDirty(); calendar();
      say('Saved! Changes go live in about a minute.', 'ok');
    } catch (e) { say('Couldn\'t save: ' + e.message, 'err'); }
    btn.disabled = false;
  }

  /* ---------- open / close / switch ---------- */
  async function show(g) {
    G = g; CUR = null; MONTH = null; $('#ddkDay').hidden = true;
    $$('#ddkTabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === g)));
    try { await loadMan(g); if (g === 'vocab') await ladderWords(); } catch (e) { say(e.message, 'err'); $('#ddkStatus').innerHTML = ''; $('#ddkCal').innerHTML = ''; return; }
    say(''); overview(); calendar(); markDirty();
  }
  async function openDesk() { $('#editor').hidden = true; $('#dailyEd').hidden = false; $('.wrap').classList.add('pe-wide'); show(G); }
  function closeDesk() {
    if (dirty() && !confirm('Your puzzle changes aren\'t saved. Leave the desk anyway? (They stay here until you reload.)')) return;
    $('#dailyEd').hidden = true; $('#editor').hidden = false; $('.wrap').classList.remove('pe-wide');
  }
  function init() {
    if (!$('#dailyEd')) return;
    $('#openDaily').addEventListener('click', openDesk);
    $('#ddkBack').addEventListener('click', closeDesk);
    $('#ddkSave').addEventListener('click', saveAll);
    $$('#ddkTabs button').forEach((b) => b.addEventListener('click', () => show(b.dataset.g)));
    $('#ddkPack').addEventListener('click', () => { if (MAN[G]) downloadPack().catch((e) => say(e.message, 'err')); });
    $('#ddkCheckAll').addEventListener('click', async () => {
      if (!MAN[G]) return; say('Checking every day…'); await loadAllDays(G); const words = G === 'vocab' ? await ladderWords() : null; let bad = 0;
      Object.entries(DAYS[G]).forEach(([iso, d]) => { const w = G === 'sloth' ? ['mini', 'large'].flatMap((k) => Z.cwCheck(d[k])) : Z.vvCheck(d, words); if (w.length) bad++; });
      say(bad ? `${bad} day${bad === 1 ? ' has' : 's have'} warnings: open a day to see them.` : 'Every day passes its checks.', bad ? 'err' : 'ok');
    });
    $('#ddkImportOpen').addEventListener('click', () => { if (!MAN[G]) return; $('#ddkImportText').value = ''; $('#ddkReplace').checked = false; importParse(); $('#ddkImport').showModal(); });
    $('#ddkImportClose').addEventListener('click', () => $('#ddkImport').close());
    $('#ddkImportText').addEventListener('input', () => { clearTimeout(importParse.t); importParse.t = setTimeout(importParse, 250); });
    $('#ddkImportFile').addEventListener('change', async (e) => { const f = e.target.files[0]; if (f) { $('#ddkImportText').value = await f.text(); importParse(); } });
    $('#ddkImportGo').addEventListener('click', () => importGo().catch((e) => say(e.message, 'err')));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
