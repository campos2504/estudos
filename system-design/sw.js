/* Service worker: app shell em cache para funcionar offline.
   Estratégia stale-while-revalidate para tudo que é da mesma origem: responde do cache
   imediatamente e atualiza o cache em segundo plano. Arquivos fora da lista de pré-cache
   entram no cache na primeira vez que forem pedidos.
   Depois de alterar ou criar arquivos, rode: node tools/build-sw-list.js */
'use strict';
/* PRECACHE:START — gerado por tools/build-sw-list.js; não edite à mão */
var VERSION = 'ebe346513c';
var PRECACHE = [
  './',
  'css/styles.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-apple.svg',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/icon-maskable.svg',
  'icons/icon.svg',
  'index.html',
  'js/app.js',
  'js/content/challenges.js',
  'js/content/chapters-a.js',
  'js/content/chapters-b.js',
  'js/content/chapters-c.js',
  'js/content/chapters-d.js',
  'js/content/chapters-v2a.js',
  'js/content/chapters-v2b.js',
  'js/content/estimates.js',
  'js/content/flashcards.js',
  'js/content/glossary.js',
  'js/content/interview.js',
  'js/content/videos.js',
  'js/diagram.js',
  'js/pages/challenge.js',
  'js/pages/chapter.js',
  'js/pages/estimates.js',
  'js/pages/flashcards.js',
  'js/pages/home.js',
  'js/pages/interview.js',
  'js/pages/sims.js',
  'js/pwa.js',
  'js/sims/cache.js',
  'js/sims/consistent-hashing.js',
  'js/sims/geohash.js',
  'js/sims/leaderboard.js',
  'js/sims/load-balancer.js',
  'js/sims/message-queue.js',
  'js/sims/payment.js',
  'js/sims/quorum.js',
  'js/sims/rate-limiter.js',
  'js/sims/sharding.js',
  'js/sims/snowflake.js',
  'js/sims/trie.js',
  'js/sims/url-shortener.js',
  'js/util.js',
  'manifest.webmanifest'
];
/* PRECACHE:END */
var PREFIX = 'sd-estudo-';
var CACHE = PREFIX + VERSION;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // um arquivo ausente não impede a instalação
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Vídeo vai direto à rede: o navegador pede em pedaços (Range/206), que o cache não guarda.
  if (req.destination === 'video' || req.headers.has('range') || /\.(mp4|webm|mov)$/i.test(url.pathname)) return;
  var isNav = req.mode === 'navigate';

  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(function () { return null; });

      if (hit) {
        event.waitUntil(network);
        return hit;
      }
      return network.then(function (res) {
        if (res) return res;
        if (isNav) {
          return cache.match('index.html').then(function (shell) { return shell || Response.error(); });
        }
        return Response.error();
      });
    });
  }));
});
