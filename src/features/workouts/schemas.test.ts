import { describe, expect, it } from "vitest";
import {
  directionSchema,
  muscleGroupsSchema,
  sanitizeExerciseSearch,
  templateKeySchema,
  uuidSchema,
  workoutNameSchema,
} from "./schemas";

describe("workout names", () => {
  it("accepts normal names and trims them", () => {
    expect(workoutNameSchema.parse("  Back + Biceps ")).toBe("Back + Biceps");
    expect(workoutNameSchema.parse("Push / Pull")).toBe("Push / Pull");
    expect(workoutNameSchema.parse("পা + কাঁধ")).toBe("পা + কাঁধ");
  });
  it("rejects empty, too long and markup-like names", () => {
    expect(workoutNameSchema.safeParse("   ").success).toBe(false);
    expect(workoutNameSchema.safeParse("x".repeat(41)).success).toBe(false);
    expect(workoutNameSchema.safeParse("<script>").success).toBe(false);
    expect(workoutNameSchema.safeParse("a;drop table").success).toBe(false);
  });
});

describe("muscle groups", () => {
  it("keeps valid groups once each and rejects unknown ones", () => {
    expect(muscleGroupsSchema.parse(["back", "biceps", "back"])).toEqual(["back", "biceps"]);
    expect(muscleGroupsSchema.safeParse(["abs"]).success).toBe(false);
  });
});

describe("other inputs", () => {
  it("only accepts known template keys", () => {
    expect(templateKeySchema.safeParse("ppl").success).toBe(true);
    expect(templateKeySchema.safeParse("custom-evil").success).toBe(false);
  });
  it("only accepts -1 or +1 as a move direction", () => {
    expect(directionSchema.parse("1")).toBe(1);
    expect(directionSchema.parse("-1")).toBe(-1);
    expect(directionSchema.safeParse("5").success).toBe(false);
    expect(directionSchema.safeParse("0").success).toBe(false);
  });
  it("validates ids", () => {
    expect(uuidSchema.safeParse("not-an-id").success).toBe(false);
  });
  it("cleans search text", () => {
    // commas and brackets (which mean something inside a PostgREST filter) are removed
    expect(sanitizeExerciseSearch("lat),name.eq.(x")).toBe("latname.eq.x");
    expect(sanitizeExerciseSearch("  curl  ")).toBe("curl");
    expect(sanitizeExerciseSearch("a".repeat(100))).toHaveLength(60);
  });
});

describe("custom exercise validation", () => {
  const ok = {
    name: "Landmine Press",
    muscle: "shoulders",
    equipment: "barbell",
    assisted: false,
    description: "",
  };
  it("accepts a normal exercise and turns an empty note into null", async () => {
    const { customExerciseSchema } = await import("./schemas");
    const r = customExerciseSchema.safeParse(ok);
    expect(r.success && r.data.description).toBe(null);
  });
  it("rejects markup, a missing muscle and a bad equipment value", async () => {
    const { customExerciseSchema } = await import("./schemas");
    expect(customExerciseSchema.safeParse({ ...ok, name: "<b>x</b>" }).success).toBe(false);
    expect(customExerciseSchema.safeParse({ ...ok, muscle: "" }).success).toBe(false);
    expect(customExerciseSchema.safeParse({ ...ok, equipment: "laser" }).success).toBe(false);
    expect(customExerciseSchema.safeParse({ ...ok, description: "<script>alert(1)</script>" }).success).toBe(
      false,
    );
    expect(customExerciseSchema.safeParse({ ...ok, description: "x".repeat(301) }).success).toBe(false);
  });
  it("accepts non-Latin names and slug checks reject path tricks", async () => {
    const { customExerciseSchema, exerciseSlugSchema } = await import("./schemas");
    expect(customExerciseSchema.safeParse({ ...ok, name: "বারবেল প্রেস" }).success).toBe(true);
    expect(exerciseSlugSchema.safeParse("lat-pulldown").success).toBe(true);
    expect(exerciseSlugSchema.safeParse("../etc/passwd").success).toBe(false);
    expect(exerciseSlugSchema.safeParse("Lat-Pulldown").success).toBe(false);
  });
});
