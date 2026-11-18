/*
 * MindScope service worker.
 * - Makes the app installable (a fetch handler with a real offline experience).
 * - Only page navigations are intercepted: if the network fails, the student sees
 *   /offline.html with the helplines. App data and API calls are never cached,
 *   so nothing personal is stored on the device and nothing goes stale.
 */
const CACHE = "mindscope-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});
