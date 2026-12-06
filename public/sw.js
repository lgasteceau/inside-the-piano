importScripts("/pwa-precache.js");

const { version, pages, assets } = self.pianoPrecache;
const CACHE_PREFIX = "inside-the-piano-";
const CACHE = CACHE_PREFIX + version;
const pagePaths = new Set(pages);
const assetPaths = new Set(assets);
const flightKey = (path) => `${path}?__offline_rsc=1`;

async function savePage(cache, path, flight = false) {
  const response = await fetch(path, {
    cache: "reload",
    headers: flight ? { RSC: "1" } : undefined,
  });
  const expectedType = flight ? "text/x-component" : "text/html";
  if (!response.ok || !response.headers.get("Content-Type")?.includes(expectedType)) {
    throw new Error(`Could not cache ${path} as ${expectedType}`);
  }
  await cache.put(flight ? flightKey(path) : path, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const results = await Promise.allSettled([
      cache.addAll(assets.map((path) => new Request(path, { cache: "reload" }))),
      ...pages.flatMap((path) => [savePage(cache, path), savePage(cache, path, true)]),
    ]);
    const failure = results.find((result) => result.status === "rejected");
    if (failure) {
      await caches.delete(CACHE);
      throw failure.reason;
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cachedResponse(key) {
  const cache = await caches.open(CACHE);
  return cache.match(key, { ignoreVary: true });
}

async function networkFirst(request, fallback) {
  try {
    const response = await fetch(request);
    if (response.status < 500) return response;
    return (await cachedResponse(fallback)) ?? response;
  } catch {
    return (await cachedResponse(fallback)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.headers.has("Range") || url.origin !== self.location.origin) return;

  if (assetPaths.has(url.pathname)) {
    event.respondWith(cachedResponse(url.pathname).then((response) => response ?? fetch(request)));
  } else if (pagePaths.has(url.pathname)) {
    if (request.mode === "navigate") {
      event.respondWith(networkFirst(request, url.pathname));
    } else if (request.headers.get("RSC") === "1") {
      // A full Flight payload works independently of the caller's router state and prefetch key.
      event.respondWith(networkFirst(request, flightKey(url.pathname)));
    }
  }
});
