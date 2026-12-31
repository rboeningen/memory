// Réseau d'abord (toujours à jour), copie locale si hors ligne.
const CACHE = 'memory-v6', MEDIAS = 'medias-2'; // changer MEDIAS quand des photos ou des sons sont remplacés
const FICHIERS = ['./', 'index.html', 'style.css', 'styles.css', 'themes.js', 'styles.js', 'reglages.js', 'decor.js', 'sons.js', 'perso.js', 'jeu.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'credits.html',
  ...['zilla-slab-500', 'zilla-slab-700', 'caprasimo-400', 'pixelify-sans-500', 'pixelify-sans-700', 'bowlby-one-400', 'josefin-sans-300', 'josefin-sans-400', 'pacifico-400', 'barlow-500', 'barlow-700', 'cinzel-600', 'gochi-hand-400', 'cormorant-600', 'cormorant-700', 'alfa-slab-one-400', 'chango-400', 'barlow-condensed-600'].map(p => `polices/${p}.woff2`), 'polices/LICENCES.txt'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('memory-') && k !== CACHE) || (k.startsWith('medias') && k !== MEDIAS)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.includes('/medias/')) { // fichiers fixes : copie locale d'abord
    e.respondWith(caches.open(MEDIAS).then(async c => {
      const deja = await c.match(e.request);
      if (deja) return deja;
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
      return r;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copie))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
