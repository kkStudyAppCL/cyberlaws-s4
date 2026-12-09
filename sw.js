// KK Learning App - Cyber Law: there is NO offline copy of the notes (they are for registered students only).
// This worker exists only to remove any copy that an older version of the app stored on a device.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: "window" });
    cs.forEach(c => { try { c.navigate(c.url); } catch (e) {} });
  })());
});
