// Offline-first service worker. The build emits /bible/precache-manifest.json listing every app file,
// so the entire app (UI, fonts, Bibles) works with no connection after the first load.
// This worker is scoped to /bible/ so it can live next to the church app's own Angular service worker.
const BASE = '/bible/';
const CACHE_NAME = 'bible-reader-cache-v30';
const KEEP = ['piper-voices']; // natural-voice files (owned by the voice engine)
const CORE = [BASE, BASE + 'index.html', BASE + 'manifest.json', BASE + 'icon.svg'];

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  let list = [];
  try {
    const r = await fetch(BASE + 'precache-manifest.json', { cache: 'no-store' });
    if (r.ok) list = (await r.json()).map(u => BASE + String(u).replace(/^\//, ''));
  } catch (e) { /* dev server: no manifest */ }
  try {
    const r = await fetch(BASE + 'bibles/index.json');
    if (r.ok) {
      const versions = await r.json();
      // Extra versions (precache:false) are fetched when the user taps Download, so first install stays small.
      list.push(BASE + 'bibles/index.json', ...versions.filter(v => v.precache !== false).map(v => `${BASE}bibles/${v.id}.json`));
    }
  } catch (e) { /* offline during update: keep old cache */ }
  await Promise.all([...new Set([...CORE, ...list])].map(u => cache.add(u).catch(() => {})));
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && !KEEP.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cacheFirst = async request => {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && request.method === 'GET') cache.put(request, res.clone()).catch(() => {});
  return res;
};

const networkFirstDoc = async request => {
  const cache = await caches.open(CACHE_NAME);
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(request, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok) cache.put(BASE + 'index.html', res.clone()).catch(() => {});
    return res;
  } catch (e) {
    return (await cache.match(BASE + 'index.html')) || (await cache.match(BASE)) || new Response('Offline', { status: 503 });
  }
};

const staleWhileRevalidate = async request => {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(request, { ignoreVary: true });
  const net = fetch(request).then(res => { if (res.ok) cache.put(request, res.clone()); return res; }).catch(() => hit);
  return hit || net;
};

// Cross-origin isolation lets ONNX use multiple threads (much faster natural voice). Safari ignores
// 'credentialless' and simply runs single-threaded.
const iso = res => {
  if (!res || res.type === 'opaque' || res.status === 0 || res.status === 101) return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'credentialless');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (!url.pathname.startsWith(BASE)) return; // never touch the church app's own files
  const rel = url.pathname.slice(BASE.length); // path inside the reader, e.g. 'bibles/kjv.json'
  if (rel.startsWith('voices/')) return; // cached by the voice engine itself (Cache API 'piper-voices')

  if (request.mode === 'navigate') return event.respondWith(networkFirstDoc(request).then(iso));
  if (/^(assets|bibles|ort|models|workers|strongs|commentary|piper)\//.test(rel) || /\.(woff2?|ttf|svg|png|ico)$/.test(rel)) {
    return event.respondWith(cacheFirst(request).then(iso));
  }
  event.respondWith(staleWhileRevalidate(request).then(iso));
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
