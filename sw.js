// Hält die leere Hülle der App bereit, damit sie auch ohne Internet aufgeht. Deine Daten laufen nicht hier durch.
const LAGER = 'huelle-78a80aa2c2', TEILE = ['./', 'handy.css', 'verbindung.js', 'verstehen.js', 'gewohnheiten.js', 'szene.js', 'orte.js', 'handy.js', 'app.webmanifest', 'symbol-192.png'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(LAGER).then(l => l.addAll(TEILE.map(t => new Request(t, { cache: 'reload' }))))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== LAGER).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { // frisch aus dem Netz, nach drei Sekunden oder ohne Netz aus dem Lager
    const lager = await caches.open(LAGER), da = await lager.match(e.request, { ignoreSearch: true });
    const netz = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) lager.put(e.request.url.split(/[?#]/)[0], r.clone()); return r; });
    if (!da) return netz;
    return Promise.race([netz.then(r => (r.ok ? r : da)).catch(() => da), new Promise(r => setTimeout(() => r(da.clone()), 3000))]);
  })());
});
