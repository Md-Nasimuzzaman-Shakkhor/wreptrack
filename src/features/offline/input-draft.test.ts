import { describe, expect, it } from "vitest";
import { clearInputDraft, readInputDraft, writeInputDraft } from "./input-draft";
import type { KeyValueStore } from "./queue";

const U = "11111111-1111-4111-8111-111111111111";
const S = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const E = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const mem = (): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
};

describe("typed-but-unsaved weight", () => {
  it("is remembered per person, workout and exercise", () => {
    const s = mem();
    writeInputDraft(s, U, S, E, { weight: "47.5", unit: "lb" });
    expect(readInputDraft(s, U, S, E)).toEqual({ weight: "47.5", unit: "lb" });
    expect(readInputDraft(s, U, S, "cccccccc-cccc-4ccc-8ccc-cccccccccccc")).toBeNull();
    expect(readInputDraft(s, "22222222-2222-4222-8222-222222222222", S, E)).toBeNull();
  });

  it("keeps half-typed numbers, and clearing the box forgets it", () => {
    const s = mem();
    writeInputDraft(s, U, S, E, { weight: "47.", unit: "kg" });
    expect(readInputDraft(s, U, S, E)?.weight).toBe("47.");
    writeInputDraft(s, U, S, E, { weight: "  ", unit: "kg" });
    expect(readInputDraft(s, U, S, E)).toBeNull();
  });

  it("is cleared after a save", () => {
    const s = mem();
    writeInputDraft(s, U, S, E, { weight: "55", unit: "kg" });
    clearInputDraft(s, U, S, E);
    expect(readInputDraft(s, U, S, E)).toBeNull();
  });

  it("ignores damaged or hostile stored text", () => {
    const s = mem();
    const k = [...(writeInputDraft(s, U, S, E, { weight: "1", unit: "kg" }), s.data.keys())][0];
    for (const bad of [
      "{oops",
      "[]",
      '{"weight":"<script>","unit":"kg"}',
      '{"weight":"55","unit":"stone"}',
      '{"weight":"123456789","unit":"kg"}',
      '{"weight":5,"unit":"kg"}',
    ]) {
      s.data.set(k, bad);
      expect(readInputDraft(s, U, S, E)).toBeNull();
    }
  });

  it("a blocked store never throws", () => {
    const blocked: KeyValueStore = {
      getItem: () => {
        throw new Error("x");
      },
      setItem: () => {
        throw new Error("x");
      },
      removeItem: () => {
        throw new Error("x");
      },
    };
    expect(() => writeInputDraft(blocked, U, S, E, { weight: "5", unit: "kg" })).not.toThrow();
    expect(readInputDraft(blocked, U, S, E)).toBeNull();
    expect(() => clearInputDraft(blocked, U, S, E)).not.toThrow();
  });
});
