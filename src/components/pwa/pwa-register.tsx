"use client";

import { useEffect } from "react";
import { startInstallCapture } from "./install";

/**
 * Starts the service worker and listens for the "install" offer. Mounted once in the root layout.
 * The service worker only runs in a production build (in development it would keep serving old files).
 */
export function PwaRegister() {
  useEffect(() => {
    startInstallCapture();
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // development: remove a worker left over from an earlier production run, so old files are never served
      void navigator.serviceWorker
        .getRegistrations()
        .then((list) => list.forEach((r) => void r.unregister()));
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* no service worker (blocked or unsupported): the app works the same, just without the offline page */
    });
  }, []);
  return null;
}
