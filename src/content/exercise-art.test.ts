import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONVENTION_HELP, CONVENTION_LABEL, EXERCISE_CATALOG, defaultConvention } from "./exercise-catalog";

const root = process.cwd();

describe("exercise illustrations", () => {
  it("every catalogue exercise has an SVG in /public/exercises/<muscle>/<slug>.svg", () => {
    const missing = EXERCISE_CATALOG.filter(
      (e) => !existsSync(join(root, "public", "exercises", e.muscleGroup, `${e.slug}.svg`)),
    ).map((e) => e.slug);
    expect(missing).toEqual([]);
  });

  it("each SVG is a labelled, monochrome, script-free image", () => {
    const palette = new Set(
      ["#151719", "#1d2023", "#343A40", "#929BA5", "#C8CDD3", "#F4F4F4", "#4b535b", "#6b747d", "none"].map(
        (c) => c.toLowerCase(),
      ),
    );
    for (const e of EXERCISE_CATALOG) {
      const svg = readFileSync(join(root, "public", "exercises", e.muscleGroup, `${e.slug}.svg`), "utf8");
      expect(svg.startsWith("<svg"), e.slug).toBe(true);
      expect(svg, e.slug).toContain(`aria-label="${e.name}"`);
      expect(svg, e.slug).not.toMatch(/<script|onload=|href=/i);
      const colours = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{6}|none)"/g)].map((m) =>
        m[1].toLowerCase(),
      );
      expect(
        colours.filter((c) => !palette.has(c)),
        e.slug,
      ).toEqual([]);
      expect(svg.length, e.slug).toBeLessThan(12_000);
    }
  });
});

describe("weight conventions", () => {
  it("every convention has a label and a plain-language rule", () => {
    for (const k of Object.keys(CONVENTION_LABEL) as (keyof typeof CONVENTION_LABEL)[]) {
      expect(CONVENTION_LABEL[k].length).toBeGreaterThan(2);
      expect(CONVENTION_HELP[k].length).toBeGreaterThan(10);
    }
  });

  it("custom exercises derive their convention from the equipment", () => {
    expect(defaultConvention("barbell", false)).toBe("total_with_bar");
    expect(defaultConvention("ez_bar", false)).toBe("total_with_bar");
    expect(defaultConvention("smith", false)).toBe("total_with_bar");
    expect(defaultConvention("dumbbell", false)).toBe("per_dumbbell");
    expect(defaultConvention("cable", false)).toBe("machine_stack");
    expect(defaultConvention("machine", false)).toBe("machine_stack");
    expect(defaultConvention("bodyweight", false)).toBe("added_load");
    expect(defaultConvention("machine", true)).toBe("assistance");
    expect(defaultConvention("bodyweight", true)).toBe("assistance");
  });

  it("the catalogue agrees with the equipment rule (except assisted machines)", () => {
    for (const e of EXERCISE_CATALOG) {
      if (e.convention === "assistance") continue;
      expect(e.convention, e.slug).toBe(defaultConvention(e.equipment, false));
    }
  });
});
