"use client";

import { useEffect } from "react";

/**
 * Registers Eleehia's app-shell-only PWA Service Worker.
 * Strictly avoids caching sensitive clinical data (see /public/sw.js).
 */
export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-blocking PWA registration
      });
    }
  }, []);

  return null;
}
