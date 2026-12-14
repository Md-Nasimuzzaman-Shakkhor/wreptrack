import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_QUEUE,
  QUEUE_KEY,
  discardFailed,
  dropPendingFor,
  enqueue,
  forUser,
  isNetworkFailure,
  labelFor,
  parseQueue,
  processQueue,
  readQueue,
  retryFailed,
  type KeyValueStore,
  type QueuedSave,
  type SendOutcome,
} from "./queue";

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const S1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const E1 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const E2 = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const save = (id: string, o: Partial<Parameters<typeof enqueue>[1]> = {}) => ({
  id,
  userId: U1,
  sessionId: S1,
  exerciseId: E1,
  weight: "55",
  unit: "kg" as const,
  ...o,
});

let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

describe("queueing a save", () => {
  it("keeps a good save, with the weight written canonically", () => {
    const r = enqueue(store, save("a", { weight: "47.50" }), 1000);
    expect(r.ok).toBe(true);
    expect(readQueue(store)).toEqual([
      {
        id: "a",
        userId: U1,
        sessionId: S1,
        exerciseId: E1,
        weight: "47.5",
        unit: "kg",
        queuedAt: 1000,
        status: "pending",
      },
    ]);
  });

  it("refuses nonsense instead of storing it (negative, too heavy, text, bad ids)", () => {
    for (const weight of ["", "abc", "-5", "2001", "1.234"]) {
      expect(enqueue(store, save("x", { weight })).ok).toBe(false);
    }
    expect(enqueue(store, save("x", { sessionId: "not-a-uuid" })).ok).toBe(false);
    expect(enqueue(store, save("x", { userId: "nope" })).ok).toBe(false);
    expect(readQueue(store)).toEqual([]);
  });

  it("the same save id twice is ONE entry (a double tap cannot double it)", () => {
    enqueue(store, save("same"));
    enqueue(store, save("same"));
    expect(readQueue(store)).toHaveLength(1);
  });

  it("stops at the maximum instead of growing without end", () => {
    for (let i = 0; i < MAX_QUEUE; i++) expect(enqueue(store, save(`id-${i}`)).ok).toBe(true);
    expect(enqueue(store, save("one-too-many"))).toEqual({ ok: false, reason: "full" });
  });

  it("tells the caller when the phone refuses to store it (storage full or blocked)", () => {
    const blocked: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    expect(enqueue(blocked, save("a"))).toEqual({ ok: false, reason: "storage" });
  });
});

it("allows 0 (bodyweight exercises add 0 kg); the server decides per exercise", () => {
  expect(enqueue(store, save("zero", { weight: "0" })).ok).toBe(true);
});

describe("a damaged store never breaks anything", () => {
  it("ignores bad JSON, wrong shapes and half-valid entries", () => {
    expect(parseQueue(null)).toEqual([]);
    expect(parseQueue("{not json")).toEqual([]);
    expect(parseQueue('{"a":1}')).toEqual([]);
    const good: QueuedSave = {
      id: "g",
      userId: U1,
      sessionId: S1,
      exerciseId: E1,
      weight: "50",
      unit: "kg",
      queuedAt: 1,
      status: "pending",
    };
    const bad = [
      { ...good, weight: "-1" },
      { ...good, unit: "stone" },
      { ...good, status: "done" },
      { ...good, queuedAt: "x" },
      null,
      7,
    ];
    expect(parseQueue(JSON.stringify([good, ...bad]))).toEqual([good]);
  });

  it("a throwing store reads as empty", () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(readQueue(broken)).toEqual([]);
  });
});

describe("sending the queue", () => {
  const ok: () => Promise<SendOutcome> = async () => ({ kind: "saved" });

  it("sends oldest first and removes what was saved", async () => {
    enqueue(store, save("late"), 3000);
    enqueue(store, save("early", { exerciseId: E2 }), 1000);
    const order: string[] = [];
    const r = await processQueue(store, U1, async (e) => {
      order.push(e.id);
      return { kind: "saved" };
    });
    expect(order).toEqual(["early", "late"]);
    expect(r).toEqual({ synced: 2, rejected: 0, waiting: 0 });
    expect(readQueue(store)).toEqual([]);
    expect(store.data.has(QUEUE_KEY)).toBe(false);
  });

  it("stops at the first network failure and keeps everything not yet sent", async () => {
    enqueue(store, save("1"), 1);
    enqueue(store, save("2"), 2);
    enqueue(store, save("3"), 3);
    let calls = 0;
    const r = await processQueue(store, U1, async () => {
      calls++;
      return calls === 1 ? { kind: "saved" } : { kind: "network" };
    });
    expect(calls).toBe(2);
    expect(r).toEqual({ synced: 1, rejected: 0, waiting: 2 });
    expect(readQueue(store).map((i) => [i.id, i.status])).toEqual([
      ["2", "pending"],
      ["3", "pending"],
    ]);
  });

  it("a thrown error counts as a network failure (nothing is lost)", async () => {
    enqueue(store, save("1"));
    const r = await processQueue(store, U1, async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(r.waiting).toBe(1);
    expect(readQueue(store)[0].status).toBe("pending");
  });

  it("a refusal marks that entry failed with the reason, and carries on with the others", async () => {
    enqueue(store, save("bad"), 1);
    enqueue(store, save("good", { exerciseId: E2 }), 2);
    const r = await processQueue(store, U1, async (e) =>
      e.id === "bad" ? { kind: "rejected", error: "This workout is finished." } : { kind: "saved" },
    );
    expect(r).toEqual({ synced: 1, rejected: 1, waiting: 0 });
    expect(readQueue(store)).toEqual([
      expect.objectContaining({ id: "bad", status: "failed", error: "This workout is finished." }),
    ]);
  });

  it("failed entries are not retried by themselves", async () => {
    enqueue(store, save("bad"));
    await processQueue(store, U1, async () => ({ kind: "rejected", error: "no" }));
    let calls = 0;
    await processQueue(store, U1, async () => {
      calls++;
      return { kind: "saved" };
    });
    expect(calls).toBe(0);
  });

  it("only sends MY entries (a shared phone never sends someone else's weights)", async () => {
    enqueue(store, save("mine"), 1);
    enqueue(store, save("theirs", { userId: U2 }), 2);
    const sent: string[] = [];
    await processQueue(store, U1, async (e) => {
      sent.push(e.id);
      return { kind: "saved" };
    });
    expect(sent).toEqual(["mine"]);
    expect(readQueue(store).map((i) => i.id)).toEqual(["theirs"]);
  });

  it("an entry another tab already sent is not sent again", async () => {
    enqueue(store, save("1"), 1);
    enqueue(store, save("2", { exerciseId: E2 }), 2);
    const sent: string[] = [];
    await processQueue(store, U1, async (e) => {
      sent.push(e.id);
      // meanwhile another tab sends and removes entry 2
      if (e.id === "1") {
        store.removeItem(QUEUE_KEY);
        enqueue(store, save("1"), 1);
      }
      return { kind: "saved" };
    });
    expect(sent).toEqual(["1"]);
  });

  it("an empty queue sends nothing", async () => {
    let calls = 0;
    const r = await processQueue(store, U1, async () => (calls++, { kind: "saved" }));
    expect(calls).toBe(0);
    expect(r).toEqual({ synced: 0, rejected: 0, waiting: 0 });
    void ok;
  });
});

describe("retry and discard", () => {
  it("Retry puts only MY failed entries back to waiting; Discard removes only my failed entries", async () => {
    enqueue(store, save("a"), 1);
    enqueue(store, save("b", { userId: U2 }), 2);
    await processQueue(store, U1, async () => ({ kind: "rejected", error: "no" }));
    // make U2's entry failed too
    await processQueue(store, U2, async () => ({ kind: "rejected", error: "no" }));
    expect(retryFailed(store, U1)).toBe(1);
    expect(readQueue(store).map((i) => [i.id, i.status])).toEqual([
      ["a", "pending"],
      ["b", "failed"],
    ]);
    await processQueue(store, U1, async () => ({ kind: "rejected", error: "no" }));
    expect(discardFailed(store, U1)).toBe(1);
    expect(readQueue(store).map((i) => i.id)).toEqual(["b"]);
  });

  it("Discard never removes entries that are still waiting", () => {
    enqueue(store, save("waiting"));
    expect(discardFailed(store, U1)).toBe(0);
    expect(forUser(readQueue(store), U1)).toHaveLength(1);
  });
});

describe("an online save or correction replaces what is waiting", () => {
  it("drops only MY waiting entries for that exact workout and exercise", () => {
    enqueue(store, save("mine-a"), 1);
    enqueue(store, save("mine-b", { exerciseId: E2 }), 2);
    enqueue(store, save("theirs", { userId: U2 }), 3);
    enqueue(store, save("other-session", { sessionId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd" }), 4);
    expect(dropPendingFor(store, U1, S1, E1)).toBe(1);
    expect(readQueue(store).map((i) => i.id)).toEqual(["mine-b", "theirs", "other-session"]);
  });

  it("keeps a refused (failed) entry so it is still shown", async () => {
    enqueue(store, save("bad"));
    await processQueue(store, U1, async () => ({ kind: "rejected", error: "no" }));
    expect(dropPendingFor(store, U1, S1, E1)).toBe(0);
    expect(readQueue(store)).toHaveLength(1);
  });
});

describe("oversized error text in a hand-edited queue", () => {
  it("is not accepted", () => {
    const e = {
      id: "g",
      userId: U1,
      sessionId: S1,
      exerciseId: E1,
      weight: "50",
      unit: "kg",
      queuedAt: 1,
      status: "failed",
      error: "x".repeat(201),
    };
    expect(parseQueue(JSON.stringify([e]))).toEqual([]);
    expect(parseQueue(JSON.stringify([{ ...e, error: "x".repeat(200) }]))).toHaveLength(1);
  });
});

describe("status words", () => {
  it("failed beats saving beats offline draft; nothing waiting = no label", () => {
    expect(labelFor({ syncing: false, pending: 0, failed: 0 })).toBeNull();
    expect(labelFor({ syncing: false, pending: 2, failed: 0 })).toBe("OFFLINE DRAFT");
    expect(labelFor({ syncing: true, pending: 2, failed: 0 })).toBe("SAVING");
    expect(labelFor({ syncing: true, pending: 2, failed: 1 })).toBe("SYNC FAILED");
  });
});

describe("telling a network failure from a refusal", () => {
  it("recognises the usual browser errors", () => {
    expect(isNetworkFailure(new TypeError("Failed to fetch"))).toBe(true);
    expect(isNetworkFailure(new Error("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(isNetworkFailure(new Error("Load failed"))).toBe(true);
    expect(isNetworkFailure(new Error("Something else entirely"))).toBe(false);
  });
});
