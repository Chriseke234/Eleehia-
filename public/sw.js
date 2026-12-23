/**
 * Eleehia Progressive Web App Service Worker
 *
 * SECURITY POLICY (Security Spec Section 9):
 * - Caches ONLY explicitly allowlisted non-sensitive static shell assets.
 * - NEVER caches API responses, personal health records, prescriptions,
 *   lab results, clinical documents, or authenticated portal pages
 *   (/patient, /doctor, /professional, /hospital, /laboratory, /pharmacy, /admin, /login, /signup).
 */

const SHELL_CACHE = "eleehia-shell-v4";
const STATIC_ALLOWLIST = [
  "/manifest.json",
  "/images/eleehia-logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const BYPASS_PREFIXES = [
  "/api/",
  "/patient",
  "/doctor",
  "/professional",
  "/hospital",
  "/laboratory",
  "/pharmacy",
  "/admin",
  "/login",
  "/signup",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/invite",
  "/verification-pending",
];

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Eleehia — Offline</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAFBF9;color:#0F172A;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
    main{max-width:380px;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:28px}
    h1{margin:0 0 8px;font-size:20px;color:#0B2B1E}
    p{margin:0 0 18px;font-size:14px;line-height:1.5;color:#475569}
    button{background:#2E6B4E;color:#fff;border:0;border-radius:10px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <main>
    <h1>You are offline</h1>
    <p>Check your internet connection and try again to access your Eleehia workspace.</p>
    <button onclick="location.reload()">Try Again</button>
  </main>
</body>
</html>`;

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
    BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
  ) {
    return;
  }

  // Serve explicitly allowlisted static shell assets from cache first
  if (STATIC_ALLOWLIST.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  // Network-first handler for public page navigations with a zero-PHI offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_FALLBACK_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          })
      )
    );
  }
});
