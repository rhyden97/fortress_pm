// Fortress does not cache vault data. This worker only makes the app
// installable on Android/Chrome; every request still goes to the network.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Intentionally empty: the browser still treats this as a fetch handler.
});
