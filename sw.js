/* salwa-offline v1 (2026-12-28) — offline support for masarat-salwa.github.io
   Core (HTML/CSS/JS/fonts/logo) is precached on install so the site structure
   and text content open with no network. Images/audio/video/PDF are cached
   at runtime only after the visitor actually loads them.
   Limits: runtime cache keeps at most 700 visited media files, each at most
   10 MB; older entries are dropped first. The browser may evict earlier
   under storage pressure.
   Updates never freeze: pages and code are network-first (fresh copy when
   online, cache only as fallback), media is cache-first, and this worker
   activates immediately (skipWaiting + clients.claim). */
const REPO = 'masarat-salwa.github.io';
const VERSION = 'v1-20261228';
const CORE_CACHE = REPO + '-core-' + VERSION;
const RUNTIME_CACHE = REPO + '-runtime-' + VERSION;
const LEGACY_PREFIXES = [];
const PORTAL_ONLY = true;
const MAX_RUNTIME_ENTRIES = 700;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const CORE = [
 "./",
 "assets/fonts/amiri-bold.ttf",
 "assets/fonts/amiri-bold.woff2",
 "assets/fonts/amiri-regular.ttf",
 "assets/fonts/amiri-regular.woff2",
 "assets/fonts/cairo.ttf",
 "assets/fonts/cairo.woff2",
 "assets/fonts/ibm-plex-sans-arabic-400-arabic.woff2",
 "assets/fonts/ibm-plex-sans-arabic-400-latin.woff2",
 "assets/fonts/ibm-plex-sans-arabic-500-arabic.woff2",
 "assets/fonts/ibm-plex-sans-arabic-500-latin.woff2",
 "assets/fonts/ibm-plex-sans-arabic-600-arabic.woff2",
 "assets/fonts/ibm-plex-sans-arabic-600-latin.woff2",
 "assets/fonts/ibm-plex-sans-arabic-700-arabic.woff2",
 "assets/fonts/ibm-plex-sans-arabic-700-latin.woff2",
 "assets/fonts/ibm-plex.css",
 "assets/hero-atrium.jpg",
 "assets/logo.png",
 "index.html",
 "privacy.html",
 "privacy.js",
 "regulation.html"
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    await Promise.all(CORE.map(async (u) => {
      try {
        const res = await fetch(u, { cache: 'reload' });
        if (res && res.ok) await cache.put(u, res);
      } catch (err) { /* one missing file must not block offline for the rest */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = [CORE_CACHE, RUNTIME_CACHE];
    const names = await caches.keys();
    await Promise.all(names.filter((n) => {
      if (keep.indexOf(n) !== -1) return false;
      // Only this site's own caches: every Salwa site shares one origin,
      // so deleting other names would wipe the other books' offline data.
      return n.indexOf(REPO + '-') === 0 ||
        LEGACY_PREFIXES.some((p) => n.indexOf(p) === 0);
    }).map((n) => caches.delete(n)));
    if (self.navigator && navigator.storage && navigator.storage.persist) {
      try { await navigator.storage.persist(); } catch (err) {}
    }
    await self.clients.claim();
  })());
});

async function matchOwn(req) {
  for (const name of [CORE_CACHE, RUNTIME_CACHE]) {
    const cache = await caches.open(name);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
  }
  return null;
}

async function trimRuntime(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_RUNTIME_ENTRIES;
  for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
}

async function putRuntime(req, res) {
  try {
    if (!res || !res.ok || res.status !== 200) return;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_FILE_BYTES) return;
    const cache = await caches.open(RUNTIME_CACHE);
    if (!len) {
      const blob = await res.clone().blob();
      if (blob.size > MAX_FILE_BYTES) return;
    }
    await cache.put(req, res.clone());
    await trimRuntime(cache);
  } catch (err) {}
}

async function cacheFullCopy(url) {
  try {
    if (await matchOwn(url)) return;
    const res = await fetch(url);
    await putRuntime(url, res);
  } catch (err) {}
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

async function networkFirst(e, req, isNavigate) {
  try {
    const res = await withTimeout(fetch(req), isNavigate ? 6000 : 4000);
    if (res && res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CORE_CACHE).then((c) => c.put(req, copy)).catch(() => {}));
    }
    return res;
  } catch (err) {
    const hit = await matchOwn(req);
    if (hit) return hit;
    if (isNavigate) {
      const home = (await matchOwn('./index.html')) || (await matchOwn('./'));
      if (home) return home;
    }
    throw err;
  }
}

async function cacheFirst(e, req) {
  const hit = await matchOwn(req);
  if (hit) return hit;
  const res = await fetch(req);
  e.waitUntil(putRuntime(req, res.clone()));
  return res;
}

async function rangeResponse(hit, rangeHeader) {
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  let start = m && m[1] ? Number(m[1]) : 0;
  let end = m && m[2] ? Number(m[2]) : blob.size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, blob.size - Number(m[2])); end = blob.size - 1; }
  end = Math.min(end, blob.size - 1);
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  }
  const slice = blob.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    headers: {
      'Content-Type': hit.headers.get('content-type') || 'application/octet-stream',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
      'Content-Length': String(slice.size),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;
  if (PORTAL_ONLY) {
    // The portal worker sits at the origin root, above every book site.
    // Handle only the portal's own paths; book paths belong to each book's
    // own worker (or the network until that worker is installed).
    const p = url.pathname;
    const own = p === '/' || p === '/index.html' || p === '/regulation.html' ||
      p === '/privacy.html' || p === '/privacy.js' || p.indexOf('/assets/') === 0;
    if (!own) return;
  }
  if (req.headers.has('range')) {
    e.respondWith((async () => {
      const hit = await matchOwn(req);
      if (hit) return rangeResponse(hit, req.headers.get('range'));
      const res = await fetch(req);
      e.waitUntil(cacheFullCopy(req.url));
      return res;
    })());
    return;
  }
  const isNavigate = req.mode === 'navigate';
  const isCode = /\.(?:html?|css|js|json|webmanifest)$/i.test(url.pathname) ||
    url.pathname.endsWith('/');
  e.respondWith(isNavigate || isCode ? networkFirst(e, req, isNavigate) : cacheFirst(e, req));
});

self.addEventListener('message', (e) => {
  const data = e.data || {};
  if (data.type !== 'salwa-warm' || !Array.isArray(data.urls)) return;
  // First visit: page media loaded before this worker took control.
  // Warm the runtime cache with what the page actually used.
  e.waitUntil((async () => {
    for (const u of data.urls.slice(0, 300)) {
      try {
        const url = new URL(u);
        if (url.origin !== location.origin) continue;
        if (PORTAL_ONLY && url.pathname.indexOf('/assets/') !== 0) continue;
        await cacheFullCopy(url.href);
      } catch (err) {}
    }
  })());
});
