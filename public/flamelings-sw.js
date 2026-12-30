/* Flamelings is gone. This replaces its service worker on devices that had the
 * game: it clears the game's offline copies and removes itself. */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("flamelings-"))
          .map((key) => caches.delete(key))
      );
      await self.registration.unregister();
    })()
  );
});
