/**
 * Eleehia Progressive Web App Service Worker
 *
 * SECURITY POLICY (Security Spec Section 9):
 * - Caches ONLY explicitly allowlisted non-sensitive static shell assets.
 * - NEVER caches API responses, personal health records, prescriptions,
 *   lab results, clinical documents, or authenticated portal pages
 *   (/patient, /doctor, /professional, /hospital, /laboratory, /pharmacy, /admin, /login, /signup).
 */

const SHELL_CACHE = "eleehia-shell-v3";
const STATIC_ALLOWLIST = [
  "/manifest.json",
  "/images/eleehia-logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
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

  // Strictly bypass all API routes, auth routes, and protected portal workspaces
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/patient") ||
    url.pathname.startsWith("/doctor") ||
    url.pathname.startsWith("/professional") ||
    url.pathname.startsWith("/hospital") ||
    url.pathname.startsWith("/laboratory") ||
    url.pathname.startsWith("/pharmacy") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/signup")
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
