"use client";

import { useEffect } from "react";

/**
 * Registers the service worker in production so offline fallback works
 * without requiring the user to enable Web Push first.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker registration is progressive enhancement; ignore failures silently.
    });
  }, []);

  return null;
}
