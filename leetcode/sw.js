// Service worker: app instalável e funcionando offline.
//  - Arquivos do app (mesma origem): pré-cache na instalação + stale-while-revalidate
//    (responde do cache na hora e atualiza em segundo plano).
//  - Pyodide (cdn.jsdelivr.net/pyodide/...): cache-first, para o Python funcionar offline
//    depois do primeiro uso. As URLs têm a versão, então nunca ficam desatualizadas.
// A lista abaixo é regravada por `node tools/build-sw-list.js` (que também atualiza VERSION).

// BEGIN GENERATED
const VERSION = "2ba1ab19fe";
const APP_SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "content-perf/01-two-pointers.js",
  "content-perf/02-hashing.js",
  "content-perf/03-sliding-window.js",
  "content-perf/04-prefix-sum.js",
  "content-perf/05-kadane.js",
  "content-perf/06-matrix.js",
  "content-perf/07-stack.js",
  "content-perf/08-monotonic-deque.js",
  "content-perf/09-binary-search.js",
  "content-perf/10-linked-list.js",
  "content-perf/11-design-structures.js",
  "content-perf/12-trees-dfs.js",
  "content-perf/13-trees-bfs.js",
  "content-perf/14-heap.js",
  "content-perf/15-intervals-greedy.js",
  "content-perf/16-backtracking.js",
  "content-perf/17-graphs.js",
  "content-perf/18-weighted-graphs.js",
  "content-perf/19-graphs-advanced.js",
  "content-perf/20-trie.js",
  "content-perf/21-bit-manipulation.js",
  "content-perf/22-math.js",
  "content-perf/23-dp-1d.js",
  "content-perf/24-dp-2d.js",
  "content-py/01-two-pointers.js",
  "content-py/02-hashing.js",
  "content-py/03-sliding-window.js",
  "content-py/04-prefix-sum.js",
  "content-py/05-kadane.js",
  "content-py/06-matrix.js",
  "content-py/07-stack.js",
  "content-py/08-monotonic-deque.js",
  "content-py/09-binary-search.js",
  "content-py/10-linked-list.js",
  "content-py/11-design-structures.js",
  "content-py/12-trees-dfs.js",
  "content-py/13-trees-bfs.js",
  "content-py/14-heap.js",
  "content-py/15-intervals-greedy.js",
  "content-py/16-backtracking.js",
  "content-py/17-graphs.js",
  "content-py/18-weighted-graphs.js",
  "content-py/19-graphs-advanced.js",
  "content-py/20-trie.js",
  "content-py/21-bit-manipulation.js",
  "content-py/22-math.js",
  "content-py/23-dp-1d.js",
  "content-py/24-dp-2d.js",
  "content/01-two-pointers.js",
  "content/02-hashing.js",
  "content/03-sliding-window.js",
  "content/04-prefix-sum.js",
  "content/05-kadane.js",
  "content/06-matrix.js",
  "content/07-stack.js",
  "content/08-monotonic-deque.js",
  "content/09-binary-search.js",
  "content/10-linked-list.js",
  "content/11-design-structures.js",
  "content/12-trees-dfs.js",
  "content/13-trees-bfs.js",
  "content/14-heap.js",
  "content/15-intervals-greedy.js",
  "content/16-backtracking.js",
  "content/17-graphs.js",
  "content/18-weighted-graphs.js",
  "content/19-graphs-advanced.js",
  "content/20-trie.js",
  "content/21-bit-manipulation.js",
  "content/22-math.js",
  "content/23-dp-1d.js",
  "content/24-dp-2d.js",
  "css/styles.css",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png",
  "icons/icon-maskable.svg",
  "icons/icon.svg",
  "js/app.js",
  "js/editor.js",
  "js/interview.js",
  "js/lint.js",
  "js/pwa.js",
  "js/py-harness.js",
  "js/runner-core.js",
  "js/runner.js",
  "js/srs.js",
  "js/study.js",
  "js/vendor/acorn.min.js",
  "js/visualizer.js",
  "js/workspace.js",
];
// END GENERATED

const APP_CACHE = "lc-app-" + VERSION;
const PY_CACHE = "lc-pyodide";
const isPyodide = (url) => url.hostname === "cdn.jsdelivr.net" && url.pathname.startsWith("/pyodide/");

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_CACHE);
      // Um a um: um arquivo ausente não impede a instalação.
      await Promise.all(
        APP_SHELL.map((u) =>
          fetch(new Request(u, { cache: "reload" }))
            .then((r) => (r.ok ? cache.put(u, r) : null))
            .catch(() => null)
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([APP_CACHE, PY_CACHE]);
      for (const key of await caches.keys()) if (key.startsWith("lc-") && !keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })()
  );
});

async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(APP_CACHE);
  const isNav = req.mode === "navigate";
  const cached = (await cache.match(req, { ignoreSearch: true })) || (isNav ? (await cache.match("index.html")) || (await cache.match("./")) : undefined);
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const res = await network;
  return res || new Response("Offline", { status: 503, statusText: "Offline", headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

async function cacheFirst(req) {
  const cache = await caches.open(PY_CACHE);
  const cached = await cache.match(req, { ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Vídeo vai direto à rede: o navegador pede em pedaços (Range/206), que o cache não guarda.
  if (req.destination === "video" || req.headers.has("range") || /\.(mp4|webm|mov)$/i.test(url.pathname)) return;
  if (url.origin === self.location.origin) event.respondWith(staleWhileRevalidate(event, req));
  else if (isPyodide(url)) event.respondWith(cacheFirst(req));
});
