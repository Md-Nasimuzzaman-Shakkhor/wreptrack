// The offline save queue: pure logic, no React and no network. It decides what is kept on the phone, in what
// order it is sent, and what happens when a send fails. The browser pieces (storage, online events, the server
// call) are plugged in from outside, so every rule here can be tested.
//
// Why this is safe to replay: the server's `save_exercise_record` is idempotent. Saving the same weight twice
// changes nothing, and saving several weights for one exercise keeps the BEST (for assisted exercises the LOWEST).
// A weight that is replayed after the workout was finished is refused by the server and shown as SYNC FAILED.

import { parseWeight } from "@/features/sessions/weight";

export type QueuedSave = {
  /** made on the phone when the save was queued; used to remove exactly this entry */
  id: string;
  /** whose weight this is: only that person's account ever sends it */
  userId: string;
  sessionId: string;
  exerciseId: string;
  /** canonical number as text, e.g. "47.5" */
  weight: string;
  unit: "kg" | "lb";
  queuedAt: number;
  /** pending = waiting for a connection; failed = the server refused it (shown as SYNC FAILED) */
  status: "pending" | "failed";
  error?: string;
};

export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const QUEUE_KEY = "wreptrack.offline-queue.v1";
/** More than this and something is wrong; the phone refuses to queue more rather than grow without end. */
export const MAX_QUEUE = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Accepts only well-formed entries, so a damaged or hand-edited store can never crash the app or send garbage. */
function valid(x: unknown): x is QueuedSave {
  if (typeof x !== "object" || x === null) return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    e.id.length > 0 &&
    e.id.length <= 64 &&
    typeof e.userId === "string" &&
    UUID.test(e.userId) &&
    typeof e.sessionId === "string" &&
    UUID.test(e.sessionId) &&
    typeof e.exerciseId === "string" &&
    UUID.test(e.exerciseId) &&
    typeof e.weight === "string" &&
    parseWeight(e.weight) !== null &&
    (e.unit === "kg" || e.unit === "lb") &&
    typeof e.queuedAt === "number" &&
    Number.isFinite(e.queuedAt) &&
    (e.status === "pending" || e.status === "failed") &&
    (e.error === undefined || (typeof e.error === "string" && e.error.length <= 200))
  );
}

export function parseQueue(raw: string | null): QueuedSave[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(valid).slice(0, MAX_QUEUE) : [];
  } catch {
    return [];
  }
}

export function readQueue(store: KeyValueStore): QueuedSave[] {
  try {
    return parseQueue(store.getItem(QUEUE_KEY));
  } catch {
    return [];
  }
}

/** false when the phone refused to store it (storage full or blocked): the caller must tell the person. */
function writeQueue(store: KeyValueStore, items: readonly QueuedSave[]): boolean {
  try {
    if (items.length === 0) store.removeItem(QUEUE_KEY);
    else store.setItem(QUEUE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export type EnqueueResult =
  { ok: true; entry: QueuedSave } | { ok: false; reason: "invalid" | "full" | "storage" };

export function enqueue(
  store: KeyValueStore,
  input: {
    id: string;
    userId: string;
    sessionId: string;
    exerciseId: string;
    weight: string;
    unit: "kg" | "lb";
  },
  now: number = Date.now(),
): EnqueueResult {
  const w = parseWeight(input.weight);
  if (w === null) return { ok: false, reason: "invalid" };
  const entry: QueuedSave = { ...input, weight: String(w), queuedAt: now, status: "pending" };
  if (!valid(entry)) return { ok: false, reason: "invalid" };
  const items = readQueue(store);
  if (items.some((i) => i.id === entry.id)) return { ok: true, entry }; // same save twice = one entry
  if (items.length >= MAX_QUEUE) return { ok: false, reason: "full" };
  return writeQueue(store, [...items, entry]) ? { ok: true, entry } : { ok: false, reason: "storage" };
}

export function remove(store: KeyValueStore, id: string): void {
  writeQueue(
    store,
    readQueue(store).filter((i) => i.id !== id),
  );
}

/** Only my own entries (a shared phone never sends someone else's weights). */
export const forUser = (items: readonly QueuedSave[], userId: string) =>
  items.filter((i) => i.userId === userId);

function patch(store: KeyValueStore, id: string, change: Partial<QueuedSave>): void {
  writeQueue(
    store,
    readQueue(store).map((i) => (i.id === id ? { ...i, ...change } : i)),
  );
}

/**
 * Forget the waiting weights for one exercise of one workout. Called after an ONLINE save or correction of that
 * same exercise, so an old queued weight can never be replayed later and undo what the person just chose.
 */
export function dropPendingFor(
  store: KeyValueStore,
  userId: string,
  sessionId: string,
  exerciseId: string,
): number {
  const items = readQueue(store);
  const keep = items.filter(
    (i) =>
      !(
        i.userId === userId &&
        i.sessionId === sessionId &&
        i.exerciseId === exerciseId &&
        i.status === "pending"
      ),
  );
  if (keep.length !== items.length) writeQueue(store, keep);
  return items.length - keep.length;
}

/** Failed entries go back to waiting (the person pressed Retry). */
export function retryFailed(store: KeyValueStore, userId: string): number {
  let n = 0;
  writeQueue(
    store,
    readQueue(store).map((i) => {
      if (i.userId === userId && i.status === "failed") {
        n += 1;
        return { ...i, status: "pending" as const, error: undefined };
      }
      return i;
    }),
  );
  return n;
}

/** Throw away failed entries on purpose (the person pressed Discard). Pending ones are never discarded this way. */
export function discardFailed(store: KeyValueStore, userId: string): number {
  const items = readQueue(store);
  const keep = items.filter((i) => !(i.userId === userId && i.status === "failed"));
  writeQueue(store, keep);
  return items.length - keep.length;
}

/** What the server said about one send. */
export type SendOutcome =
  | { kind: "saved" }
  /** the server answered and said no: retrying the same thing will not help */
  | { kind: "rejected"; error: string }
  /** no answer (offline, bad signal): keep it and try again later */
  | { kind: "network" };

export type SyncSummary = { synced: number; rejected: number; waiting: number };

/**
 * Sends my pending entries, oldest first, one at a time.
 *  - saved    → removed from the phone
 *  - rejected → kept, marked failed with the reason (never retried by itself)
 *  - network  → stop right away, everything not yet sent stays pending
 * Each entry is re-read before it is sent, so an entry that another tab already sent is not sent twice.
 */
export async function processQueue(
  store: KeyValueStore,
  userId: string,
  send: (entry: QueuedSave) => Promise<SendOutcome>,
): Promise<SyncSummary> {
  const summary: SyncSummary = { synced: 0, rejected: 0, waiting: 0 };
  const ids = forUser(readQueue(store), userId)
    .filter((i) => i.status === "pending")
    .sort((a, b) => a.queuedAt - b.queuedAt)
    .map((i) => i.id);

  for (let n = 0; n < ids.length; n++) {
    const entry = readQueue(store).find((i) => i.id === ids[n]);
    if (!entry || entry.status !== "pending" || entry.userId !== userId) continue;
    let outcome: SendOutcome;
    try {
      outcome = await send(entry);
    } catch {
      outcome = { kind: "network" };
    }
    if (outcome.kind === "saved") {
      remove(store, entry.id);
      summary.synced += 1;
    } else if (outcome.kind === "rejected") {
      patch(store, entry.id, { status: "failed", error: outcome.error.slice(0, 200) });
      summary.rejected += 1;
    } else {
      summary.waiting = ids.length - n;
      return summary;
    }
  }
  return summary;
}

/** The little status words shown to the person. */
export type SyncLabel = "SAVED" | "SAVING" | "OFFLINE DRAFT" | "SYNC FAILED";

export function labelFor(opts: { syncing: boolean; pending: number; failed: number }): SyncLabel | null {
  if (opts.failed > 0) return "SYNC FAILED";
  if (opts.syncing) return "SAVING";
  if (opts.pending > 0) return "OFFLINE DRAFT";
  return null;
}

/** A client-made id for a queued save (uses the browser's UUID maker; the fallback is for old browsers only). */
export function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Network failures from a server action show up as a thrown error, not as a normal answer. */
export function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const name = error instanceof Error ? error.name : "";
  const msg = error instanceof Error ? error.message : String(error);
  return name === "TypeError" || /failed to fetch|network|load failed|fetch failed|aborted/i.test(msg);
}
