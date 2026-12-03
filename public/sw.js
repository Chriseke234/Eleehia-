/**
 * Eleehia Progressive Web App Service Worker
 *
 * SECURITY POLICY (Architecture Spec Section 14):
 * - Caches ONLY non-sensitive static shell assets (icons, manifest, logo).
 * - NEVER caches API responses, personal health records, prescriptions,
 *   lab results, clinical documents, or authenticated HTML pages.
 */

const SHELL_CACHE = "eleehia-shell-v1";
const STATIC_ALLOWLIST = [
  "/manifest.json",
  "/images/eleehia-logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(STATIC_ALLOWLIST))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Strictly bypass all API routes, auth routes, and protected workspace data
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/patient") ||
    url.pathname.startsWith("/professional") ||
    url.pathname.startsWith("/hospital") ||
    url.pathname.startsWith("/laboratory") ||
    url.pathname.startsWith("/pharmacy") ||
    url.pathname.startsWith("/admin")
  ) {
    return;
  }

  // Only serve explicitly allowlisted static shell assets from cache
  if (STATIC_ALLOWLIST.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
  }
});
