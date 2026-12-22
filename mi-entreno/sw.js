/* Mi entreno: guarda la app en el celular para que abra sin señal.
   Con internet muestra siempre la versión más nueva; si la red falla o tarda, usa la guardada.
   Solo atiende los archivos de su propia carpeta. */
const CACHE = 'mi-entreno-v2';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const ESPERA = 2500;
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
  e.waitUntil((async () => {
    const viejas = (await caches.keys()).filter(k => k.startsWith('mi-entreno-') && k !== CACHE);
    await Promise.all(viejas.map(k => caches.delete(k)));
    await self.clients.claim();
    /* La primera versión abría siempre la copia guardada: si venimos de ella, recarga para mostrar la nueva.
       No se espera a que cargue: la página nueva la sirve este mismo archivo, que recién atiende cuando termina de activarse. */
    if (viejas.includes('mi-entreno-v1')) {
      const abiertas = await self.clients.matchAll({ type: 'window' });
      abiertas.forEach(c => { try { c.navigate(c.url.split('#')[0]).catch(() => {}); } catch (err) { /* se verá al abrir de nuevo */ } });
    }
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const pagina = r.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = (await c.match(r, { ignoreSearch: true })) || (pagina ? await c.match('./') : undefined);
    const red = fetch(r).then(res => { if (sirve(res)) c.put(pagina ? './' : r, res.clone()); return res; });
    if (!guardado) return red;
    if (!pagina) { red.catch(() => {}); return guardado; }
    return Promise.race([
      red.then(res => (res.ok ? res : guardado)).catch(() => guardado),
      new Promise(ok => setTimeout(() => ok(guardado), ESPERA))
    ]);
  })());
});
