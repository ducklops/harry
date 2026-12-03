/* =========================================================================
   HARRY — DOWNTIME DESK (part of the console)
   Takes the site down and brings it back, posts updates, and keeps the
   uptime log. Writes status.js (only the block between its STATUS markers)
   and uptime.json, in one commit, when you press Publish.
   Uses the console's GitHub connection (window.HarryConsole).
   ========================================================================= */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  if (!$('#downEd')) return;
  const D = window.HarryDown, K = window.JungleKit, esc = (s) => (K ? K.esc(s) : String(s == null ? '' : s));
  const C = () => window.HarryConsole;

  const KINDS = {
    maintenance: { label: 'Maintenance', title: 'Back soon', msg: 'The jungle’s having a tidy-up, so the site is closed for a little while.' },
    outage: { label: 'Emergency', title: 'Something’s broken', msg: 'Something’s gone wrong and the site is offline while it gets fixed. Sorry!' },
    service: { label: 'A service is down', title: 'Waiting on {service}', msg: 'Something the site relies on ({service}) isn’t working right now, so the site is paused until it’s back.' }
  };
  const LABELS = [['investigating', 'Looking into it'], ['identified', 'Found the problem'], ['fixing', 'Fixing it'], ['monitoring', 'Keeping an eye on it'], ['update', 'Update'], ['resolved', 'Fixed']];
  const DEFAULT = { on: false, id: '', type: 'maintenance', service: '', title: '', message: '', since: '', until: '', autoEnd: false, updates: [], links: [], socials: true, notify: true, history: true, bots: false };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let ST = null, ST0 = null, LOG = null, LOG0 = null, SRC = '', loaded = false;

  function ukLong(t) { try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(t).toLocaleString(); } }
  function words(ms) { const m = Math.max(1, Math.round(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return d ? d + 'd' + (h ? ' ' + h + 'h' : '') : h ? h + 'h' + (mm ? ' ' + mm + 'm' : '') : mm + 'm'; }
  function fromNow(t) { const m = Math.round((t - Date.now()) / 6e4); return m < 1 ? 'in under a minute' : 'in ' + words(t - Date.now()); }
  const msg = (t, k = '') => { const m = $('#ddMsg'); m.textContent = t; m.className = 'msg ' + k; };
  const dirty = () => !!ST && (!same(ST, ST0) || !same(LOG, LOG0));
  function mark() {
    const d = dirty();
    $('#ddBar').classList.toggle('dirty', d);
    $('#ddUnsaved').textContent = d ? 'Changes not published yet' : 'Everything is published';
    state();
  }

  /* ---------- the line on the main console screen (reads the live site) ---------- */
  function liveLine() {
    fetch('status.js?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
      const st = D && D.parse(t), line = $('#downLine'); if (!st || !line) return;
      const x = D.info(st), now = Date.now();
      line.textContent = D.active(x, now) ? '⚠ The site is DOWN for visitors' + (x.since != null ? ', since ' + ukLong(x.since) : '') + '.'
        : x.on && x.since != null && x.since > now ? 'Downtime is scheduled for ' + ukLong(x.since) + '.' : 'The site is up. Everything’s normal.';
      line.style.color = D.active(x, now) ? '#ffb4a8' : '';
    }).catch(() => { const l = $('#downLine'); if (l) l.textContent = ''; });
  }
  liveLine();

  /* ---------- open / close ---------- */
  async function open() {
    if (!C() || !C().AUTH) return;
    $('#editor').hidden = true; $('#downEd').hidden = false; $('.wrap').classList.add('pe-wide'); scrollTo(0, 0);
    if (loaded) { draw(); return; }
    $('#ddBody').innerHTML = '<p class="hint">Loading…</p>';
    try {
      SRC = (await C().readFile('status.js')) || '';
      if (!/\/\*STATUS\*\/[\s\S]*?\/\*END\*\//.test(SRC)) { const r = await fetch('status.js', { cache: 'no-store' }); SRC = r.ok ? await r.text() : ''; }
      if (!/\/\*STATUS\*\//.test(SRC)) throw new Error('Couldn’t find status.js in the repository. Upload it first (it came with the downtime update).');
      ST = Object.assign(clone(DEFAULT), D.parse(SRC) || {}); ST0 = clone(ST);
      const raw = await C().readFile('uptime.json');
      try { LOG = raw ? JSON.parse(raw) : null; } catch (e) { LOG = null; }
      if (!LOG || typeof LOG !== 'object') LOG = { trackingSince: D.ukStamp(Date.now()).slice(0, 10), incidents: [] };
      LOG.incidents = LOG.incidents || [];
      LOG0 = raw ? clone(LOG) : null;
      loaded = true; draw();
    } catch (e) { $('#ddBody').innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
  }
  function close() {
    if (dirty() && !confirm('You have downtime changes that aren’t published. Leave them for now? (They stay here until you reload.)')) return;
    $('#downEd').hidden = true; $('#editor').hidden = false; $('.wrap').classList.remove('pe-wide'); scrollTo(0, 0);
  }
  $('#openDown').addEventListener('click', open);
  $('#ddBack').addEventListener('click', close);

  /* ---------- the desk ---------- */
  function liveInfo() { return D.info(ST0); }
  function state() {
    const box = $('#ddState'); if (!box || !ST) return;
    const live = liveInfo(), draft = D.info(ST), now = Date.now();
    let k = '', t;
    if (D.active(live, now)) { k = 'err'; t = 'The site is DOWN for visitors' + (live.since != null ? ', since ' + ukLong(live.since) + ' (' + words(now - live.since) + ')' : '') + '.'; }
    else if (live.on && live.since != null && live.since > now) { k = 'warn'; t = 'Downtime is scheduled: the site closes ' + ukLong(live.since) + ' (' + fromNow(live.since) + ').'; }
    else if (live.on && live.autoEnd) { k = 'warn'; t = 'The site came back by itself at ' + ukLong(live.until) + '. Press Bring the site back to log it.'; }
    else t = 'The site is up. Everything’s normal.';
    if (!same(ST, ST0)) {
      if (!k) k = 'warn';
      t += ' Publish to make your changes live: ' + (draft.on ? (D.active(draft, now) ? 'the site will go down.' : draft.since != null && draft.since > now ? 'downtime will be scheduled for ' + ukLong(draft.since) + '.' : 'the site will stay up.') : 'the site will be up.');
    }
    box.className = 'state ' + k; box.textContent = t;
    const by = $('#ddBypass'); let mine = false;
    try { mine = live.on && localStorage.getItem(D.BYPASS) === live.id; } catch (e) { /* off */ }
    by.textContent = mine ? 'Stop looking around' : 'Look around on this device';
    by.disabled = !mine && !D.active(live, now);
    $('#ddSvc').hidden = ST.type !== 'service';
    const kd = KINDS[ST.type] || KINDS.maintenance;
    $('#ddTitle').placeholder = kd.title; $('#ddMsgIn').placeholder = kd.msg;
  }

  function draw() {
    const on = !!ST.on;
    $('#ddBody').innerHTML = `<div class="dd">
      <div class="state" id="ddState"></div>
      <div class="btns">
        ${on ? '<button class="btn go" type="button" id="ddEnd">✓ Bring the site back</button>' : '<button class="btn del" type="button" id="ddStart">⚠ Take the site down</button>'}
        <button class="btn" type="button" id="ddPrev">Preview the page</button>
        <button class="btn" type="button" id="ddPrevBack">Preview “we’re back”</button>
        <a class="btn" href="down/" target="_blank" rel="noopener">Live status page ↗</a>
      </div>
      ${on ? '<label class="lbl" for="ddNote">Note for the uptime log when it’s back (optional)</label><input type="text" id="ddNote" placeholder="e.g. Moved to a faster server">' : ''}
      <p class="hint">While it’s on, every page sends visitors to <code>/down/</code>. This console keeps working. Nothing changes until you press <b>Publish</b>, and anyone already on the status page sees changes within a minute.</p>

      <h2>What’s happening</h2>
      <div class="two">
        <div><label class="lbl" for="ddType">Kind of downtime</label><select id="ddType" data-k="type"><option value="maintenance">Maintenance (planned)</option><option value="outage">Emergency (something broke)</option><option value="service">A service we rely on is down</option></select></div>
        <div id="ddSvc"><label class="lbl" for="ddService">Which service?</label><input type="text" id="ddService" data-k="service" placeholder="e.g. Letterboxd, the weather"></div>
      </div>
      <label class="lbl" for="ddTitle">Headline <span style="text-transform:none;letter-spacing:0">(blank = the standard one, shown greyed out)</span></label><input type="text" id="ddTitle" data-k="title" maxlength="60">
      <label class="lbl" for="ddMsgIn">Message <span style="text-transform:none;letter-spacing:0">(new line = new paragraph)</span></label><textarea id="ddMsgIn" data-k="message" rows="3"></textarea>

      <h2>Timing</h2>
      <div class="two">
        <div><label class="lbl" for="ddSince">Down since (UK time)</label><input type="datetime-local" id="ddSince" data-k="since"><p class="hint">Starts the “down for” counter. A time in the future schedules it.</p></div>
        <div><label class="lbl" for="ddUntil">Expected back (UK time, optional)</label><input type="datetime-local" id="ddUntil" data-k="until"><p class="hint">Shows a countdown and a growing vine. Blank if you’re not sure.</p></div>
      </div>
      <div class="btns" id="ddQuick"><span class="hint" style="margin:0">Back in:</span>${[[30, '30 min'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [1440, '1 day'], [0, 'Not sure']].map(([m, l]) => `<button class="btn sm" type="button" data-mins="${m}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" data-k="autoEnd"> Bring the site back by itself at the expected time</label>

      <h2>Updates</h2>
      <p class="help">Progress notes, newest at the top. Cleared when the site comes back.</p>
      <div class="stack" id="ddUps"></div>
      <div class="two" style="margin-top:4px">
        <div><label class="lbl" for="ddUl">Label</label><select id="ddUl">${LABELS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        <div><label class="lbl" for="ddUt">Update</label><input type="text" id="ddUt" placeholder="e.g. Found it, swapping the server over now"></div>
      </div>
      <div class="btns"><button class="btn sm" type="button" id="ddUadd">Add update</button></div>

      <h2>Keeping people posted</h2>
      <label class="lbl" for="ddLinks">Extra links (one per line: Label | link)</label><textarea id="ddLinks" rows="2" placeholder="Harry on Instagram | https://instagram.com/…"></textarea>
      <p class="hint">A sign-up form link works here too.</p>
      <label class="check"><input type="checkbox" data-k="socials"> Also show the social links from the main page</label>
      <label class="check"><input type="checkbox" data-k="notify"> Show the “Wake me when it’s back” button (a notification and a bird call when it’s back, while the page is open)</label>
      <label class="check"><input type="checkbox" data-k="history"> Show the uptime log on the status page</label>
      <label class="check"><input type="checkbox" data-k="bots"> Let search engines keep seeing the normal site (helps Google if it’s down for days)</label>

      <h2>Look around while it’s down</h2>
      <p class="help">Lets this browser see the normal site during downtime, with a little reminder in the corner. Everyone else still gets the status page. Ends by itself when the downtime does.</p>
      <button class="btn" type="button" id="ddBypass"></button>

      <h2>Uptime log</h2>
      <p class="help">Every outage is added here when you bring the site back. You can fix or add entries by hand.</p>
      <label class="lbl" for="ddTrack">Records began</label><input type="date" id="ddTrack" style="max-width:220px">
      <p class="hint">Uptime is worked out from this day.</p>
      <div class="stack" id="ddLog" style="margin-top:12px"></div>
      <div class="btns"><button class="btn sm" type="button" id="ddLadd">+ Add a past outage</button></div>
    </div>`;

    const body = $('#ddBody');
    body.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') el.checked = !!ST[k]; else el.value = ST[k] == null ? '' : ST[k];
      el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { ST[k] = el.type === 'checkbox' ? el.checked : el.value; mark(); });
    });
    $('#ddLinks').value = (ST.links || []).map((l) => (l.label ? l.label + ' | ' : '') + l.url).join('\n');
    $('#ddLinks').addEventListener('input', (e) => {
      ST.links = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const parts = l.split('|'); let url = parts.pop().trim(); const label = parts.join('|').trim();
        if (!/^(https?:|mailto:)/i.test(url)) url = /@/.test(url) && !/\//.test(url) ? 'mailto:' + url : 'https://' + url;
        return { label, url };
      });
      mark();
    });
    $('#ddTrack').value = LOG.trackingSince || '';
    $('#ddTrack').addEventListener('input', (e) => { LOG.trackingSince = e.target.value; mark(); });

    const start = $('#ddStart');
    if (start) start.addEventListener('click', () => {
      const now = Date.now(), since = D.ukTime(ST.since);
      if (!ST.since || since == null || since < now - 6 * 3600e3) ST.since = D.ukStamp(now);   // now, unless you've typed a recent or future time
      const until = D.ukTime(ST.until); if (until != null && until < now) ST.until = '';
      ST.id = 'down-' + D.ukStamp(now).replace(/\D/g, '').slice(2, 12); ST.on = true; ST.updates = [];
      draw(); mark();
    });
    const end = $('#ddEnd');
    if (end) end.addEventListener('click', () => {
      const live = liveInfo(), now = Date.now();
      const went = live.on && live.id === String(ST.id || ST.since) && live.since != null && live.since <= now;
      if (!confirm(went ? 'Bring the site back? This goes in the uptime log. Then press Publish.' : 'This downtime never went live, so it’ll just be cancelled. Carry on?')) return;
      if (went) {
        const stop = live.autoEnd && live.until != null && live.until < now ? live.until : now;
        LOG.incidents.unshift({ id: live.id, type: ST.type, service: ST.service || '', title: ST.title || '', start: D.ukStamp(live.since), end: D.ukStamp(stop), note: ($('#ddNote') && $('#ddNote').value.trim()) || '' });
      }
      Object.assign(ST, { on: false, updates: [], autoEnd: false, since: '', until: '', title: '', message: '' });
      draw(); mark();
    });
    $('#ddQuick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mins]'); if (!b) return;
      const m = +b.dataset.mins, base = Math.max(Date.now(), D.ukTime(ST.since) || 0);
      ST.until = m ? D.ukStamp(base + m * 6e4) : ''; $('#ddUntil').value = ST.until; mark();
    });

    function ups() {
      const list = ST.updates || [];
      $('#ddUps').innerHTML = list.length ? list.map((u, i) => {
        const lab = (LABELS.find((l) => l[0] === u.label) || [0, u.label || ''])[1], t = D.ukTime(u.at);
        return `<div class="item"><div>${esc(u.text)}<small>${esc(lab)} · ${esc(t != null ? ukLong(t) : u.at)}</small></div><button class="btn sm del" type="button" data-del="${i}">Remove</button></div>`;
      }).join('') : '<div class="empty">No updates yet.</div>';
    }
    ups();
    $('#ddUadd').addEventListener('click', () => {
      const t = $('#ddUt').value.trim(); if (!t) { $('#ddUt').focus(); return; }
      ST.updates = [{ at: D.ukStamp(Date.now()), label: $('#ddUl').value, text: t }].concat(ST.updates || []);
      $('#ddUt').value = ''; ups(); mark();
    });
    $('#ddUt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ddUadd').click(); } });
    $('#ddUps').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (!b) return; ST.updates.splice(+b.dataset.del, 1); ups(); mark(); });

    function preview(back) {
      try { localStorage.setItem('harry-down-draft', JSON.stringify({ status: Object.assign({}, ST, { on: true }), uptime: LOG })); }
      catch (e) { msg('Your browser blocked storage, so the preview can’t open.', 'err'); return; }
      window.open('down/?preview' + (back ? '=back' : ''), '_blank', 'noopener');
    }
    $('#ddPrev').addEventListener('click', () => preview(false));
    $('#ddPrevBack').addEventListener('click', () => preview(true));
    $('#ddBypass').addEventListener('click', () => {
      const live = liveInfo();
      try {
        if (localStorage.getItem(D.BYPASS) === live.id) localStorage.removeItem(D.BYPASS);
        else { localStorage.setItem(D.BYPASS, live.id); window.open('./', '_blank', 'noopener'); }
      } catch (e) { msg('Your browser blocked storage, so this can’t be switched on.', 'err'); }
      state();
    });

    function logList() {
      const list = LOG.incidents;
      $('#ddLog').innerHTML = list.length ? list.map((x, i) => {
        const s = D.ukTime(x.start), e = D.ukTime(x.end);
        return `<div class="entry" data-i="${i}"><div class="eh"><span>${esc(s != null ? ukLong(s) : 'No start time')}${s != null && e != null ? ' · ' + words(e - s) : ''}</span><button class="btn sm del" type="button" data-ldel="${i}">Delete</button></div>
          <div class="two"><div><label class="lbl">What happened</label><input type="text" data-lk="title" value="${esc(x.title || '')}" placeholder="${esc((KINDS[x.type] || KINDS.maintenance).label)}"></div>
          <div><label class="lbl">Kind</label><select data-lk="type"><option value="maintenance">Maintenance</option><option value="outage">Emergency</option><option value="service">Service down</option></select></div></div>
          <div class="two"><div><label class="lbl">Down from (UK)</label><input type="datetime-local" data-lk="start" value="${esc(x.start || '')}"></div>
          <div><label class="lbl">Back at (UK)</label><input type="datetime-local" data-lk="end" value="${esc(x.end || '')}"></div></div>
          <label class="lbl">Note</label><input type="text" data-lk="note" value="${esc(x.note || '')}"></div>`;
      }).join('') : '<div class="empty">Nothing logged yet.</div>';
      $('#ddLog').querySelectorAll('.entry').forEach((b) => { b.querySelector('[data-lk="type"]').value = list[+b.dataset.i].type || 'maintenance'; });
    }
    logList();
    const logBox = $('#ddLog');
    const edit = (e) => { const f = e.target.closest('[data-lk]'), b = e.target.closest('.entry'); if (!f || !b) return; LOG.incidents[+b.dataset.i][f.dataset.lk] = f.value; mark(); };
    logBox.addEventListener('input', edit); logBox.addEventListener('change', edit);
    logBox.addEventListener('click', (e) => {
      const d = e.target.closest('[data-ldel]'); if (!d) return;
      if (!confirm('Delete this entry from the uptime log?')) return;
      LOG.incidents.splice(+d.dataset.ldel, 1); logList(); mark();
    });
    $('#ddLadd').addEventListener('click', () => {
      const end = Date.now() - 3600e3;
      LOG.incidents.unshift({ id: 'log-' + Date.now().toString(36), type: 'outage', service: '', title: '', start: D.ukStamp(end - 3600e3), end: D.ukStamp(end), note: '' });
      logList(); mark();
    });
    mark();
  }

  /* ---------- undo / publish ---------- */
  $('#ddUndo').addEventListener('click', () => {
    if (!ST || !dirty() || !confirm('Undo every downtime change you haven’t published?')) return;
    ST = clone(ST0); LOG = LOG0 ? clone(LOG0) : { trackingSince: D.ukStamp(Date.now()).slice(0, 10), incidents: [] }; draw(); msg('');
  });
  $('#ddPublish').addEventListener('click', async () => {
    if (!ST) return;
    if (!dirty()) { msg('Nothing new to publish.', 'ok'); return; }
    const btn = $('#ddPublish'); btn.disabled = true; msg('Publishing…');
    try {
      const H = C(), files = [];
      if (!same(ST, ST0)) {
        const txt = SRC.replace(/\/\*STATUS\*\/[\s\S]*?\/\*END\*\//, () => '/*STATUS*/' + JSON.stringify(ST, null, 2) + '/*END*/');
        if (!D.parse(txt)) throw new Error('status.js check failed.');
        files.push({ path: 'status.js', b64: H.b64utf8(txt) }); SRC = txt;
      }
      if (!same(LOG, LOG0)) files.push({ path: 'uptime.json', b64: H.b64utf8(JSON.stringify(LOG, null, 2) + '\n') });
      const what = ST.on !== ST0.on ? (ST.on ? 'Take the site down' : 'Bring the site back') : 'Update downtime';
      await H.commit(files, [], what + ' (console)');
      ST0 = clone(ST); LOG0 = clone(LOG);
      draw(); msg('Published! The site updates in about a minute.', 'ok'); liveLine();
    } catch (e) { msg('Couldn’t publish: ' + e.message, 'err'); }
    btn.disabled = false;
  });
  addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
  setInterval(() => { if (!$('#downEd').hidden) state(); }, 30000);
})();
