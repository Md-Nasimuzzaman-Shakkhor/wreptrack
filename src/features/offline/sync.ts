"use client";

// The browser side of the offline queue: reads the phone's storage, watches the connection, sends waiting weights
// through the SAME server action as the normal Save button, and refreshes the page when something was saved.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { saveWeight } from "@/features/sessions/actions";
import {
  QUEUE_KEY,
  discardFailed,
  dropPendingFor,
  enqueue,
  forUser,
  newId,
  parseQueue,
  processQueue,
  retryFailed,
  type EnqueueResult,
  type KeyValueStore,
  type QueuedSave,
  type SendOutcome,
} from "./queue";

const CHANGED = "wreptrack:queue-changed";

/** The phone's storage, or null when the browser blocks it (private mode on some phones). */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

const announce = () => window.dispatchEvent(new Event(CHANGED));

function subscribeQueue(cb: () => void) {
  window.addEventListener("storage", cb); // another tab changed the queue
  window.addEventListener(CHANGED, cb); // this tab changed it
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGED, cb);
  };
}
const readRaw = () => {
  try {
    return window.localStorage.getItem(QUEUE_KEY);
  } catch {
    return null;
  }
};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

/** Keep a weight on this phone until it can be sent. */
export function queueSave(
  userId: string,
  data: { sessionId: string; exerciseId: string; weight: string; unit: "kg" | "lb" },
): EnqueueResult {
  const store = browserStore();
  if (!store) return { ok: false, reason: "storage" };
  const r = enqueue(store, { id: newId(), userId, ...data });
  if (r.ok) announce();
  return r;
}

/** After an online save or correction: forget the older weights still waiting for that exercise. */
export function dropWaiting(userId: string | null, sessionId: string, exerciseId: string): void {
  const store = browserStore();
  if (!userId || !store) return;
  if (dropPendingFor(store, userId, sessionId, exerciseId) > 0) announce();
}

async function send(entry: QueuedSave): Promise<SendOutcome> {
  if (!navigator.onLine) return { kind: "network" };
  const fd = new FormData();
  fd.set("sessionId", entry.sessionId);
  fd.set("exerciseId", entry.exerciseId);
  fd.set("weight", entry.weight);
  fd.set("unit", entry.unit);
  try {
    const r = await saveWeight({ ok: false }, fd);
    return r.ok
      ? { kind: "saved" }
      : { kind: "rejected", error: r.error ?? "The server refused this weight." };
  } catch {
    // no answer from the server (or an error before it could answer): keep the weight and try again later
    return { kind: "network" };
  }
}

const RETRY_EVERY_MS = 20_000;

export function useOfflineQueue(userId: string | null) {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribeQueue, readRaw, () => null);
  const online = useOnline();
  const items = useMemo(() => (userId ? forUser(parseQueue(raw), userId) : []), [raw, userId]);
  const pending = items.filter((i) => i.status === "pending");
  const failed = items.filter((i) => i.status === "failed");
  const [syncing, setSyncing] = useState(false);
  const running = useRef(false);

  const sync = useCallback(async () => {
    const store = browserStore();
    if (!userId || !store || running.current || !navigator.onLine) return;
    running.current = true;
    setSyncing(true);
    try {
      const summary = await processQueue(store, userId, send);
      announce();
      if (summary.synced > 0) router.refresh(); // the page now shows the saved weights
    } finally {
      running.current = false;
      setSyncing(false);
    }
  }, [userId, router]);

  // send when the page opens, when the connection returns, when the tab comes back, and every 20 s while waiting
  const waiting = pending.length;
  useEffect(() => {
    if (!online || waiting === 0) return;
    void sync();
    const timer = window.setInterval(() => void sync(), RETRY_EVERY_MS);
    const onVisible = () => document.visibilityState === "visible" && void sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [online, waiting, sync]);

  const retry = useCallback(() => {
    const store = browserStore();
    if (!userId || !store) return;
    retryFailed(store, userId);
    announce();
  }, [userId]);

  const discard = useCallback(() => {
    const store = browserStore();
    if (!userId || !store) return;
    discardFailed(store, userId);
    announce();
  }, [userId]);

  return { items, pending, failed, syncing, online, sync, retry, discard };
}
