// 3D Phonemes Lab service worker: lets the app be installed and work offline.
const VERSION = '3dpl-v7';
// The voice lives in its own cache, so app updates never download it again.
const VOICE = '3dpl-voice-1';
const CORE = ['./', 'index.html', 'manifest.webmanifest',
  'src/symbols.js', 'src/engine.js', 'src/sil.js', 'src/app.js', 'src/exercises.js',
  'data/dict.json', 'data/names.json', 'data/bank.json',
  'espeak/espeak-ng.js', 'img/icon-192.png', 'img/icon-256.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    const keys = await caches.keys();
    const voice = await caches.open(VOICE);
    // move a voice saved by an older version into the voice cache before cleaning up
    if (!(await voice.keys()).length) {
      for (const k of keys) {
        if (k === VERSION || k === VOICE) continue;
        const c = await caches.open(k);
        for (const r of await c.keys()) if (new URL(r.url).pathname.endsWith('.wasm')) { const hit = await c.match(r); if (hit) await voice.put(r, hit); }
      }
    }
    await Promise.all(keys.filter((k) => k !== VERSION && k !== VOICE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // The voice (about 18 MB) never changes: keep it once downloaded.
  if (url.pathname.endsWith('.wasm')) {
    ev.respondWith(caches.open(VOICE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  // Everything else: the newest version when online, the saved copy when offline.
  ev.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
