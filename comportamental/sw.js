/* Service worker: app instalável e funcionando offline.
   Pré-cache do app shell na instalação + stale-while-revalidate (responde do cache e
   atualiza em segundo plano). Ao mudar qualquer arquivo, incremente VERSION para
   descartar o cache antigo. tools/validar.js confere se a lista abaixo está completa. */
const VERSION = 'v1';
const CACHE = 'bh-app-' + VERSION;
const APP_SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'js/content/base.js',
  'js/content/aulas.js',
  'js/content/perguntas-1.js',
  'js/content/perguntas-2.js',
  'js/util.js',
  'js/recorder.js',
  'js/pages/home.js',
  'js/pages/aulas.js',
  'js/pages/perguntas.js',
  'js/pages/historias.js',
  'js/pages/pratica.js',
  'js/pages/simulada.js',
  'js/pages/historico.js',
  'js/pages/dados.js',
  'js/pwa.js',
  'js/app.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Um a um: um arquivo ausente não impede a instalação.
      await Promise.all(
        APP_SHELL.map((u) =>
          fetch(new Request(u, { cache: 'reload' }))
            .then((r) => (r.ok ? cache.put(u, r) : null))
            .catch(() => null)
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('bh-') && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })()
  );
});

async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(CACHE);
  const isNav = req.mode === 'navigate';
  const cached = (await cache.match(req, { ignoreSearch: true })) || (isNav ? (await cache.match('index.html')) || (await cache.match('./')) : undefined);
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const res = await network;
  return res || new Response('Offline', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) event.respondWith(staleWhileRevalidate(event, req));
});
