/* =========================================================================
   HARRY — DOWNTIME SWITCH
   Loaded first in the <head> of every page.

   While downtime is on, opening any page takes visitors to /down/, the
   status page. Only the console (console.html) still opens.
   For emergencies, maintenance, or when something the site relies on
   (like the weather or Letterboxd) isn't working.

   Run it from the console: Console → Downtime desk. It writes the block
   between the STATUS markers below, and keeps the uptime log in uptime.json.

   By hand (all times are UK time, e.g. "2026-12-03T18:00"):
     on        true takes the site down, false brings it back
     id        any word, new for each outage
     type      "maintenance", "outage" (emergency) or "service" (something we rely on)
     service   for "service": what's down, e.g. "Letterboxd"
     title, message   what the page says ("" = the standard wording)
     since     when it went down. A time in the future schedules it
     until     when it should be back ("" = not sure yet)
     autoEnd   true = the site comes back by itself at "until"
     updates   progress notes: { "at": "…", "label": "fixing", "text": "…" }
     links     extra places to follow along: { "label": "…", "url": "…" }
     socials   also show the social links from site.json
     notify    show the "Wake me when it's back" button
     history   show the uptime log
     bots      true = search engines still see the normal site
   ========================================================================= */
window.HARRY_STATUS = /*STATUS*/{
  "on": true,
  "id": "down-2612031811",
  "type": "maintenance",
  "service": "",
  "title": "Maintenance Mode Test",
  "message": "We're just testing maintenance mode and the site will be back quicker than you can verbally abuse me on Twitter.",
  "since": "2026-12-03T18:11",
  "until": "2026-12-03T18:18",
  "autoEnd": true,
  "updates": [
    {
      "at": "2026-12-03T18:14",
      "label": "monitoring",
      "text": "Double-checking"
    },
    {
      "at": "2026-12-03T18:13",
      "label": "fixing",
      "text": "Repairing it for real"
    },
    {
      "at": "2026-12-03T18:13",
      "label": "identified",
      "text": "Someone hit the server with a hammer again"
    },
    {
      "at": "2026-12-03T18:13",
      "label": "fixing",
      "text": "Hitting it harder with my own hammer"
    },
    {
      "at": "2026-12-03T18:13",
      "label": "identified",
      "text": "Someone hit the server with a hammer"
    },
    {
      "at": "2026-12-03T18:13",
      "label": "investigating",
      "text": "Taking a magnifying glass to the server"
    }
  ],
  "links": [],
  "socials": true,
  "notify": true,
  "history": true,
  "bots": true
}/*END*/;

(function () {
  'use strict';
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/status\.js(?:[?#].*)?$/, '') : new URL('./', location.href).href;
  const BYPASS = 'harry-down-bypass';   // localStorage: the console's "look around anyway" (that device only)
  const CLEAR = 'harry-down-clear';     // sessionStorage: the status page saw the site come back

  /* UK wall-clock time ("2026-12-03T18:00") → exact moment, BST/GMT handled */
  function londonOffset(t) {
    try {
      const o = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(t)).forEach((p) => { o[p.type] = p.value; });
      return Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute, +o.second) - Math.floor(t / 1000) * 1000;
    } catch (e) { return -new Date(t).getTimezoneOffset() * 60000; }
  }
  function ukTime(str) {
    str = String(str || '').trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(str);
    if (!m) { const d = Date.parse(str); return isNaN(d) ? null : d; }
    const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    return guess - londonOffset(guess - londonOffset(guess));
  }
  /** moment → "YYYY-MM-DDTHH:MM" as UK clocks show it */
  function ukStamp(t) {
    try {
      const o = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(new Date(t)).forEach((p) => { o[p.type] = p.value; });
      return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}`;
    } catch (e) { return new Date(t).toISOString().slice(0, 16); }
  }
  function info(st) {
    const d = st || window.HARRY_STATUS || {};
    return { on: !!d.on, id: String(d.id || d.since || 'down'), since: ukTime(d.since), until: ukTime(d.until), autoEnd: !!d.autoEnd, bots: !!d.bots, raw: d };
  }
  function active(x, now = Date.now()) {
    if (!x || !x.on) return false;
    if (x.since != null && now < x.since) return false;               // scheduled for later
    if (x.autoEnd && x.until != null && now >= x.until) return false;   // came back by itself
    return true;
  }
  /** reads the settings out of a fresh copy of this file (the status page checks every minute) */
  function parse(text) {
    const m = /\/\*STATUS\*\/([\s\S]*?)\/\*END\*\//.exec(String(text || ''));
    return m ? JSON.parse(m[1]) : null;
  }
  function here() {
    const href = location.href.split(/[?#]/)[0];
    const rel = href.startsWith(ROOT) ? href.slice(ROOT.length) : location.pathname.replace(/^\/+/, '');
    return rel.split('/')[0].replace(/\.html?$/, '');
  }
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };

  window.HarryDown = { ROOT, BYPASS, CLEAR, ukTime, ukStamp, info, active, parse, here };

  const x = info();
  if (!active(x)) return;
  const spot = here();
  if (spot === 'console' || spot === 'down') return;
  if (x.bots && /bot|crawl|spider|slurp|facebookexternalhit|embedly|lighthouse|preview/i.test(navigator.userAgent || '')) return;
  if (get(window.localStorage, BYPASS) === x.id) {
    // the owner looking around: a little reminder in the corner
    const add = () => {
      if (document.getElementById('down-bypass')) return;
      const b = document.createElement('div'); b.id = 'down-bypass'; b.setAttribute('role', 'status');
      b.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:9999;max-width:calc(100vw - 24px);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:9px 12px;background:#6e4630;color:#f6e8c8;box-shadow:0 0 0 3px #1e120c,4px 4px 0 3px rgba(7,14,22,.5);font:600 12px/1.3 'Pixelify Sans',ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase";
      b.innerHTML = `<span>Downtime is on. Only you can see the site.</span><a href="${ROOT}down/" style="color:#c2ea6a">Status page</a><button type="button" style="font:inherit;letter-spacing:inherit;text-transform:inherit;background:#c2ea6a;color:#070e16;border:0;padding:4px 8px;cursor:pointer">Stop</button>`;
      b.querySelector('button').addEventListener('click', () => { try { localStorage.removeItem(BYPASS); } catch (e) { /* off */ } location.reload(); });
      document.body.appendChild(b);
    };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
    return;
  }
  if (get(window.sessionStorage, CLEAR) === x.id) return;   // already told it's back (this browser may have the old file cached)
  try { document.documentElement.style.visibility = 'hidden'; } catch (e) { /* fine */ }
  location.replace(ROOT + 'down/?from=' + encodeURIComponent(location.pathname + location.search + location.hash));
})();
