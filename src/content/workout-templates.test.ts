import { describe, expect, it } from "vitest";
import { CATALOG_SLUGS, EXERCISE_CATALOG, MUSCLE_GROUPS } from "./exercise-catalog";
import { DAY_PRESETS, ROUTINE_TEMPLATES, templatePayload } from "./workout-templates";

describe("exercise catalogue", () => {
  it("has 12 unique exercises in each of the six muscle groups", () => {
    expect(EXERCISE_CATALOG).toHaveLength(72);
    expect(CATALOG_SLUGS.size).toBe(72);
    for (const g of MUSCLE_GROUPS) {
      expect(EXERCISE_CATALOG.filter((e) => e.muscleGroup === g)).toHaveLength(12);
    }
  });

  it("marks only the assisted machines as 'assistance' (lower is better)", () => {
    const assisted = EXERCISE_CATALOG.filter((e) => e.convention === "assistance").map((e) => e.slug);
    expect(assisted.sort()).toEqual(["assisted-pull-up", "assisted-triceps-dip"]);
  });

  it("uses one-dumbbell weights for dumbbell exercises and total weight for barbells", () => {
    for (const e of EXERCISE_CATALOG) {
      if (e.equipment === "dumbbell") expect(e.convention).toBe("per_dumbbell");
      if (["barbell", "ez_bar", "smith"].includes(e.equipment)) expect(e.convention).toBe("total_with_bar");
    }
  });
});

describe("workout templates", () => {
  it("only reference exercises that exist in the catalogue", () => {
    for (const p of Object.values(DAY_PRESETS)) {
      for (const slug of p.exercises) expect(CATALOG_SLUGS.has(slug), `${p.key}: ${slug}`).toBe(true);
    }
  });

  it("only assign exercises that belong to the day's muscle groups", () => {
    const bySlug = new Map(EXERCISE_CATALOG.map((e) => [e.slug, e]));
    for (const p of Object.values(DAY_PRESETS)) {
      for (const slug of p.exercises) {
        expect(p.muscles, `${p.key}: ${slug}`).toContain(bySlug.get(slug)!.muscleGroup);
      }
    }
  });

  it("every routine template points at real day presets and stays within the limits", () => {
    for (const t of ROUTINE_TEMPLATES) {
      expect(t.days.length).toBeGreaterThan(0);
      expect(t.days.length).toBeLessThanOrEqual(14);
      for (const d of t.days) expect(DAY_PRESETS[d], `${t.key}: ${d}`).toBeDefined();
    }
    for (const p of Object.values(DAY_PRESETS)) expect(p.exercises.length).toBeLessThanOrEqual(30);
  });

  it("builds the create_split payload and rejects unknown templates", () => {
    const ppl = templatePayload("ppl")!;
    expect(ppl.name).toBe("Push / Pull / Legs");
    expect(ppl.days.map((d) => d.name)).toEqual(["Push", "Pull", "Legs"]);
    expect(templatePayload("nope")).toBeNull();
  });
});
