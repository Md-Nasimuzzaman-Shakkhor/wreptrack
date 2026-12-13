import { describe, expect, it } from "vitest";
import { gymRequestSchema, preferencesSchema, sanitizeSearch, uuidSchema } from "./schemas";

describe("onboarding schemas", () => {
  it("validates a gym request and drops empty optional fields", () => {
    const r = gymRequestSchema.parse({ name: " Iron House ", city: "Dhaka", area: "", location: "" });
    expect(r).toEqual({ name: "Iron House", city: "Dhaka", area: undefined, location: undefined });
  });
  it("rejects a missing city", () => {
    expect(gymRequestSchema.safeParse({ name: "Iron House", city: "" }).success).toBe(false);
  });
  it("limits weekly target to 1–7 and units to kg/lb", () => {
    expect(preferencesSchema.safeParse({ weeklyTarget: "4", weightUnit: "kg" }).success).toBe(true);
    expect(preferencesSchema.safeParse({ weeklyTarget: "0", weightUnit: "kg" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ weeklyTarget: "8", weightUnit: "kg" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ weeklyTarget: "3", weightUnit: "stone" }).success).toBe(false);
  });
  it("rejects non-UUID gym ids", () => {
    expect(uuidSchema.safeParse("1; drop table gyms").success).toBe(false);
  });
  it("sanitizes search text against filter-injection characters", () => {
    expect(sanitizeSearch("iron),name.eq.x")).toBe("ironname.eq.x");
    expect(sanitizeSearch("a%b*c\\d")).toBe("abcd");
  });
});
