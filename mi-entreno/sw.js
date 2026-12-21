/* Mi entreno: guarda la app en el celular para que abra sin señal.
   Muestra al instante lo guardado y, si hay internet, baja la versión nueva para la próxima vez.
   Solo atiende los archivos de su propia carpeta. */
const CACHE = 'mi-entreno-v1';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const sirve = r => r && r.ok && !r.redirected && r.type === 'basic';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(ARCHIVOS.map(u =>
        fetch(u, { cache: 'reload' }).then(r => (sirve(r) ? c.put(u, r) : null)).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('mi-entreno-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const pagina = r.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = (await c.match(r, { ignoreSearch: true })) || (pagina ? await c.match('./') : undefined);
    const red = fetch(r).then(res => { if (sirve(res)) c.put(pagina ? './' : r, res.clone()); return res; });
    if (guardado) { red.catch(() => {}); return guardado; }
    return red;
  })());
});
