/* Serves templates/<id>/<file> straight from Firestore (no PHP). Keep this file in the site root. */
const API = 'https://firestore.googleapis.com/v1/projects/ad-soft-technologies/databases/(default)/documents/templates/';
const KEY = '?key=AIzaSyC94YPBZNKKPIt22ociotCQbYnc2ZR6Lmw'; // public web key
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf' };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), root = new URL(self.registration.scope).pathname + 'templates/';
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(root)) return;
  const m = url.pathname.slice(root.length).match(/^([A-Za-z0-9-]{1,60})\/(.+)$/);
  if (m) e.respondWith(serve(e.request, m[1], decodeURIComponent(m[2])));
});

async function serve(req, id, path) {
  /* files that really exist on the server win (your old templates) */
  let disk = null;
  try {
    disk = await fetch(req);
    const isFallbackPage = !/\.html?$/i.test(path) && (disk.headers.get('content-type') || '').includes('text/html');
    if (disk.ok && !isFallbackPage) return disk;
  } catch (e) { /* offline or blocked: try Firestore */ }
  const missing = () => disk || new Response('Not found', { status: 404 });
  try {
    const r = await fetch(API + id + KEY, { cache: 'no-store' });
    if (!r.ok) return missing();
    const f = (await r.json()).fields;
    const fi = (f.files.arrayValue.values || []).findIndex((v) => v.stringValue === path);
    const type = TYPES[path.split('.').pop().toLowerCase()];
    if (fi < 0 || !type) return missing();
    const version = f.version.integerValue, n = Number(f.chunks.arrayValue.values[fi].integerValue);
    const cache = await caches.open('tpl-files');
    const cacheKey = `/__tpl/${id}/${version}/${encodeURIComponent(f.updatedAt.timestampValue)}/${encodeURIComponent(path)}`;
    let hit = await cache.match(cacheKey);
    if (!hit) {
      const parts = [];
      for (let ci = 0; ci < n; ci++) {
        const c = await fetch(`${API}${id}/blobs/v${version}_${fi}_${ci}${KEY}`);
        if (!c.ok) return new Response('Unavailable', { status: 502 });
        const bin = atob((await c.json()).fields.data.bytesValue || '');
        parts.push(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
      }
      await cache.put(cacheKey, new Response(new Blob(parts), { headers: { 'Content-Type': type } }));
      hit = await cache.match(cacheKey);
    }
    /* iPhones need Range replies to play audio and video */
    const range = (req.headers.get('range') || '').match(/^bytes=(\d+)-(\d*)$/);
    if (!range) return hit;
    const blob = await hit.blob(), from = Number(range[1]), to = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
    return new Response(blob.slice(from, to + 1), { status: 206, headers: { 'Content-Type': type, 'Content-Range': `bytes ${from}-${to}/${blob.size}`, 'Content-Length': String(to - from + 1) } });
  } catch (e) { return new Response('Unavailable', { status: 502 }); }
}
