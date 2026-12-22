// Rende giocabile "Passa il telefono" anche senza rete dopo la prima visita.
const CACHE = 'infiltrato-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const page = await fetch('./', { cache: 'no-cache' });
      const html = await page.clone().text();
      await cache.put('./', page);
      const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
      const local = assets.filter((url) => url.startsWith('/'));
      await cache.addAll(local);
      for (const sheet of local.filter((url) => url.endsWith('.css'))) {
        const css = await (await cache.match(sheet)).text();
        const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((m) => m[1]);
        await cache.addAll(fonts.map((url) => new URL(url, new URL(sheet, location.origin)).href));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (request.mode === 'navigate') {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) await cache.put('./', fresh.clone());
          return fresh;
        } catch {
          return (await cache.match('./')) ?? Response.error();
        }
      }
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })(),
  );
});
