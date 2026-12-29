// Scope is limited to the Academic directory. Use a fresh public shell online.
// A failed installation leaves the last complete cache in service.
const prefix = "x1-academic-static-";
const name = prefix + version;
const shell = "/x1-academic/";
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        Object.entries(files).map(
          ([path, integrity]) =>
            new Request(path, {
              credentials: "omit",
              redirect: "error",
              cache: "reload",
              integrity,
            }),
        ),
      );
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("Authorization")
  )
    return;
  if (request.mode === "navigate" && url.pathname === shell) {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await caches.match(shell, { cacheName: name })) ||
          new Response(
            "Offline copy unavailable. Reconnect to reload X1 Academic.",
            { status: 503 },
          ),
      ),
    );
  } else if (
    !url.search &&
    url.pathname !== shell &&
    Object.hasOwn(files, url.pathname)
  ) {
    event.respondWith(
      caches
        .match(url.pathname, { cacheName: name })
        .then((hit) => hit || fetch(request)),
    );
  }
});
