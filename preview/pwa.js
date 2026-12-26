/* Makes the site work as a home screen app: offline support, moving saved progress into the app,
   and a notice when a newer version is online. Loaded in the head of every page, before the page's own script. */
window.QuranApp = (() => {
  const PLAN = (sessionStorage.testApp==='1'?'app:':'')+'t:quranPath.v2', READ = (sessionStorage.testApp==='1'?'app:':'')+'t:quranReader.v1', MOVED = (sessionStorage.testApp==='1'?'app:':'')+'t:quranApp.moved', COOKIE = 'quranProgress', TAG = 'QURAN1.';
  const base = new URL('.', document.currentScript.src);
  const inApp = sessionStorage.testApp==='1';
  if (inApp) document.documentElement.classList.add('app');

  const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  /* ---------- progress as one short code ---------- */
  const enc = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

  function pack() {
    const s = read(PLAN), r = read(READ), o = {};
    if (s) {
      // ticks: two characters a day, one bit a task
      const days = [];
      for (const id in s.done || {}) {
        const m = id.match(/^(\d+)-(\d)$/);
        if (m && s.done[id]) days[+m[1] - 1] = (days[+m[1] - 1] || 0) | 1 << +m[2];
      }
      o.d = Array.from(days, x => (x || 0).toString(36).padStart(2, '0')).join('');
      o.b = s.boxes || {};
      if (s.tr) o.t = s.tr;
    }
    if (r) o.r = Object.assign({}, r, {bm: (r.bm || []).map(b => [b.s, b.a])});
    const any = o.d || (o.b && Object.keys(o.b).length) || o.t || o.r;
    return any ? TAG + enc(JSON.stringify(o)) : '';
  }

  // Everything is checked on the way in, since a pasted code could hold anything.
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function unpack(code) {
    const m = String(code).replace(/\s+/g, '').match(/QURAN1\.([\w-]+)/);
    if (!m) return null;
    let o; try { o = JSON.parse(dec(m[1])); } catch (e) { return null; }
    if (!o || typeof o !== 'object') return null;
    const done = {}, boxes = {}, out = {done, boxes, tr: ['rtl', 'ltr', 'off'].includes(o.t) ? o.t : null, reader: null};
    if (typeof o.d === 'string' && /^[0-9a-z]{0,400}$/.test(o.d))
      for (let i = 0; i < o.d.length; i += 2) { const x = parseInt(o.d.slice(i, i + 2), 36); for (let b = 0; b < 10; b++) if (x >> b & 1) done[(i / 2 + 1) + '-' + b] = 1; }
    for (const k in o.b || {}) if (/^[\u0621-\u064A]$/.test(k) && int(o.b[k], 1, 3)) boxes[k] = o.b[k];
    if (o.r && typeof o.r === 'object') {
      const r = o.r, c = out.reader = {bm: []}, pick = (k, xs) => { if (xs.includes(r[k])) c[k] = r[k]; };
      pick('dir', ['rtl', 'ltr']); pick('lay', ['word', 'line', 'off']); pick('prac', ['on', 'off']); pick('en', ['on', 'off']);
      if (int(r.size, 24, 54)) c.size = r.size;
      if (int(r.last, 1, 114)) c.last = r.last;
      if (int(r.lastAyah, 1, 286)) c.lastAyah = r.lastAyah;
      for (const b of Array.isArray(r.bm) ? r.bm : []) if (Array.isArray(b) && int(b[0], 1, 114) && int(b[1], 1, 286)) c.bm.push({s: b[0], a: b[1]});
    }
    return out;
  }

  // Adds to what is here and never takes anything away.
  function bringIn(code) {
    const x = unpack(code); if (!x) return false;
    try {
      const s = read(PLAN) || {}, r = read(READ);
      s.done = Object.assign({}, x.done, s.done);
      s.boxes = Object.assign({}, s.boxes);
      for (const k in x.boxes) s.boxes[k] = Math.max(s.boxes[k] || 1, x.boxes[k]);
      if (x.tr && !s.tr) s.tr = x.tr;
      write(PLAN, s);
      if (x.reader) {
        const n = Object.assign({}, x.reader, r), bm = [...(r && r.bm || [])];
        for (const b of x.reader.bm) if (!bm.some(y => y.s === b.s && y.a === b.a)) bm.push(b);
        n.bm = bm; write(READ, n);
      }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- from Safari into the new app ----------
     An iPhone home screen app starts with empty storage, but Safari hands it a copy of the site's cookies
     (iOS 17.2 and later). So in Safari the code also sits in a cookie for a few days, and the app picks it up once. */
  const setCookie = (v, age) => { document.cookie = `${COOKIE}=${v}; path=${base.pathname}; max-age=${age}; SameSite=Strict; Secure`; };
  const getCookie = () => (document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]+)')) || [])[1];
  function leaveForApp() {
    if (inApp || false) return;
    const v = pack();
    if (v && v.length < 3800) setCookie(v, 7 * 86400); else if (getCookie()) setCookie('', 0);
  }
  try {
    if (inApp) {
      const v = getCookie();
      if (v) {
        if (localStorage.getItem(MOVED) || bringIn(v)) { if (!localStorage.getItem(MOVED)) localStorage.setItem(MOVED, 'new'); setCookie('', 0); }
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } else leaveForApp();
  } catch (e) {}
  let t; const saved = () => { clearTimeout(t); t = setTimeout(leaveForApp, 400); };
  addEventListener('pagehide', leaveForApp);

  // True once, the first time the plan opens after progress came over from Safari.
  function justMoved() { try { if (localStorage.getItem(MOVED) !== 'new') return false; localStorage.setItem(MOVED, 'seen'); return true; } catch (e) { return false; } }

  /* ---------- offline and updates ---------- */
  const online = 'serviceWorker' in navigator && location.protocol === 'https:';
  if (online) addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(new URL('sw.js', base), {updateViaCache: 'none'});
      (await navigator.serviceWorker.ready).active.postMessage('save-text');
    } catch (e) {}
  });

  // How many surahs are saved on this device for reading offline.
  async function savedSurahs() {
    try { const k = (await caches.keys()).find(k => k.startsWith('quran:' + base.pathname + ':text')); return k ? (await (await caches.open(k)).keys()).length : 0; } catch (e) { return 0; }
  }

  // The app can stay open in the background for days, so look for a newer page when it comes back.
  let looked = 0, bar = null;
  async function look() {
    if (bar || Date.now() - looked < 5 * 60e3) return; looked = Date.now();
    try {
      const r = await fetch(location.pathname, {method: 'HEAD', cache: 'no-store'});
      if (r.ok && Date.parse(r.headers.get('last-modified')) > Date.parse(document.lastModified) + 1500) offer();
    } catch (e) {}
  }
  function offer() {
    bar = document.createElement('button');
    bar.type = 'button'; bar.textContent = 'New version ready. Tap to refresh';
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:39;border:0;border-radius:999px;padding:12px 18px;font:600 15px "Source Sans 3",system-ui,sans-serif;background:#0f5e4f;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35);white-space:nowrap;cursor:pointer';
    bar.onclick = () => location.reload();
    document.body.appendChild(bar);
  }
  if (online) {
    addEventListener('load', () => setTimeout(look, 4000));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); else leaveForApp(); });
  }

  return {inApp, pack, bringIn, saved, justMoved, savedSurahs};
})();
