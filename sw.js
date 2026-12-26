/* Offline support for the Quran Reading Path app.
   Pages always come from the network when there is one, so any change pushed to the site
   reaches the app the next time it opens. No version number to bump. The saved copy is used
   only when the phone is offline or the connection is very slow.
   The Quran text never changes, so it is saved once. If the text files are ever replaced,
   change TEXT below so phones fetch them again. */
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'quran:' + SCOPE.pathname + ':';
const SHELL = PREFIX + 'pages';
const TEXT = PREFIX + 'text-3.1.2';
const SURAHS = 114, WAIT = 3000;

const PAGES = ['./', 'path.html', 'reader.html', 'pwa.js', 'manifest.webmanifest', 'fonts/fonts.css',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon.svg'];
const FONTS = ['amiri-400-arabic', 'amiri-400-latin-ext', 'amiri-400-latin', 'amiri-700-arabic', 'amiri-700-latin-ext',
  'amiri-700-latin', 'amiri-quran-400-arabic', 'amiri-quran-400-latin', 'source-sans-3-latin-ext', 'source-sans-3-latin']
  .map(f => 'fonts/' + f + '.woff2');
const abs = p => new URL(p, SCOPE).href;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll([...PAGES, ...FONTS].map(p => new Request(abs(p), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== SHELL && k !== TEXT) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  let p = url.pathname.slice(SCOPE.pathname.length);
  if (p === '' || p === 'index.html') p = './';
  if (/^text\/\d+\.json$/.test(p)) e.respondWith(savedFirst(TEXT, p));
  else if (FONTS.includes(p)) e.respondWith(savedFirst(SHELL, p));
  else if (PAGES.includes(p)) e.respondWith(networkFirst(e, p));
});

async function savedFirst(name, p) {
  const c = await caches.open(name), hit = await c.match(abs(p));
  if (hit) return hit;
  const res = await fetch(abs(p));
  if (res.ok) await c.put(abs(p), res.clone());
  return res;
}

async function networkFirst(e, p) {
  const c = await caches.open(SHELL);
  let servedOld = false;
  const net = fetch(abs(p), {cache: 'no-cache'}).then(res => {
    if (!res.ok || res.redirected) throw new Error('http ' + res.status);
    e.waitUntil(keep(c, p, res.clone()).then(async changed => {
      const page = changed && servedOld && e.resultingClientId && await self.clients.get(e.resultingClientId);
      if (page) page.postMessage('new-version');
    }).catch(() => {}));
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = await c.match(abs(p));
  if (!saved) return net.catch(() => fetch(e.request));
  const slow = new Promise(r => setTimeout(r, WAIT, null));
  const res = await Promise.race([net.catch(() => null), slow]);
  if (!res) servedOld = true;
  return res || saved;
}

// Saves a page and says whether it differs from the copy saved before.
async function keep(c, p, res) {
  const old = await c.match(abs(p)), text = await res.clone().text();
  const changed = !!old && await old.text() !== text;
  await c.put(abs(p), res);
  return changed;
}

// An app left open in the background asks this when it comes back.
async function look(page, p) {
  const c = await caches.open(SHELL);
  let changed = false;
  for (const f of [p, 'pwa.js']) {
    const res = await fetch(abs(f), {cache: 'no-cache'}).catch(() => null);
    if (res && res.ok && !res.redirected && await keep(c, f, res)) changed = true;
  }
  if (changed) page.postMessage('new-version');
}

/* The pages ask for this after they load: save every surah, a few at a time, skipping the ones already here. */
let filling = null;
self.addEventListener('message', e => {
  if (e.data === 'save-text') e.waitUntil(filling = filling || saveText().finally(() => { filling = null; }));
  else if (e.data && PAGES.includes(e.data.look)) e.waitUntil(look(e.source, e.data.look));
});
async function saveText() {
  const c = await caches.open(TEXT);
  const have = new Set((await c.keys()).map(r => r.url));
  const todo = [];
  for (let n = 1; n <= SURAHS; n++) if (!have.has(abs('text/' + n + '.json'))) todo.push(abs('text/' + n + '.json'));
  while (todo.length) await Promise.all(todo.splice(0, 6).map(async u => {
    const res = await fetch(u);
    if (res.ok) await c.put(u, res);
  }));
}
