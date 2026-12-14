// Remembers a weight that was typed but not saved yet, so a phone that kills the tab (low memory, a call, a
// crash) does not lose it. Pure logic with an injected store; the form decides when to read and clear it.
import { parseWeight } from "@/features/sessions/weight";
import type { KeyValueStore } from "./queue";

export type InputDraft = { weight: string; unit: "kg" | "lb" };

const PREFIX = "wreptrack.input.v1:";
export const inputDraftKey = (userId: string, sessionId: string, exerciseId: string) =>
  `${PREFIX}${userId}:${sessionId}:${exerciseId}`;
const key = inputDraftKey;

/** Turns the stored text back into a draft, or null if it is missing, damaged or not a weight being typed. */
export function parseInputDraft(raw: string | null): InputDraft | null {
  try {
    if (!raw) return null;
    const d: unknown = JSON.parse(raw);
    if (typeof d !== "object" || d === null) return null;
    const { weight, unit } = d as Record<string, unknown>;
    if (typeof weight !== "string" || weight.length > 12 || (unit !== "kg" && unit !== "lb")) return null;
    // keep half-typed text like "4" or "47." but never anything that is not a number being typed
    if (!/^\d{0,4}([.,]\d{0,2})?$/.test(weight) || weight === "") return null;
    if (parseWeight(weight) === null && !/[.,]$/.test(weight)) return null;
    return { weight, unit };
  } catch {
    return null;
  }
}

export function readInputDraft(
  store: KeyValueStore,
  userId: string,
  sessionId: string,
  exerciseId: string,
): InputDraft | null {
  try {
    return parseInputDraft(store.getItem(key(userId, sessionId, exerciseId)));
  } catch {
    return null;
  }
}

export function writeInputDraft(
  store: KeyValueStore,
  userId: string,
  sessionId: string,
  exerciseId: string,
  draft: InputDraft,
): void {
  try {
    if (draft.weight.trim() === "") store.removeItem(key(userId, sessionId, exerciseId));
    else store.setItem(key(userId, sessionId, exerciseId), JSON.stringify(draft));
  } catch {
    /* storage blocked or full: the draft is a convenience, never an error */
  }
}

export function clearInputDraft(
  store: KeyValueStore,
  userId: string,
  sessionId: string,
  exerciseId: string,
): void {
  try {
    store.removeItem(key(userId, sessionId, exerciseId));
  } catch {
    /* nothing to do */
  }
}
