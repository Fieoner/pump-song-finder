// Offline after the first load: answer from the cache, then refresh the cache from the network.
const CACHE = "psf2";

addEventListener("install", event => {
  skipWaiting();
  // "reload" skips the browser's HTTP cache, so the page and the data are from the same deploy
  const files = ["./", "songs.json"].map(url => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then(cache => {
    // the phone background; not waited for, the page works without it
    cache.add("bg.avif").catch(() => {});
    return cache.addAll(files);
  }));
});

addEventListener("activate", event => {
  event.waitUntil(caches.delete("psf").then(() => clients.claim()));   // "psf": the old cache
});

addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(event.request, { ignoreSearch: true });
    const fresh = fetch(event.request).then(response => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
