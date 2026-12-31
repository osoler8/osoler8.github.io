/* Traça · mode sense connexió: desa l'aplicació i els mapes que ja s'han vist. */
const V = 'traca-2', M = 'traca-mapes', MAX = 6000;
const APP = ['./', 'index.html', 'estil.css', 'icona.svg', 'manifest.webmanifest', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', ...['geo', 'serveis', 'estat', 'exemple', 'formats', 'lents', 'meteo', 'mapa', 'cinta', 'ordres', 'app', 'mes'].map((f) => `js/${f}.js`), ...['barlow-latin-400', 'barlow-latin-500', 'barlow-latin-600', 'barlow-semi-condensed-latin-600', 'barlow-semi-condensed-latin-700'].map((f) => `fonts/${f}-normal.woff2`)];
const MAPES = /(^|\.)(openfreemap\.org|icgc\.cat|mapterhorn\.com|ign\.es)$/;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(APP.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('traca-') && n !== V && n !== M).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
let n = 0;
const desa = async (q, r) => { const c = await caches.open(M); await c.put(q, r); if (++n % 200 === 0) { const k = await c.keys(); await Promise.all(k.slice(0, Math.max(0, k.length - MAX)).map((x) => c.delete(x))); } };
self.addEventListener('fetch', (e) => {
    const q = e.request, u = new URL(q.url);
    if (q.method !== 'GET') return;
    /* L'aplicació: primer la xarxa, perquè les actualitzacions arribin; si no n'hi ha, la còpia. */
    if (u.origin === location.origin) return e.respondWith(fetch(q).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then((k) => k.put(u.origin + u.pathname, c))); } return r; }).catch(() => caches.match(u.origin + u.pathname).then((r) => r || (q.mode === 'navigate' ? caches.match('./') : Response.error()))));
    if (MAPES.test(u.hostname)) return e.respondWith(caches.match(q.url, { cacheName: M }).then((r) => r || fetch(q).then((x) => { if (x.ok && x.type !== 'opaque') e.waitUntil(desa(q.url, x.clone()).catch(() => {})); return x; })));
});
