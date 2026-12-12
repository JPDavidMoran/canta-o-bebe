import { describe, expect, it } from "vitest";
import { normalizeName, uniqueName } from "@/lib/game/names";
import { ValidationError } from "@/lib/errors";

describe("normalizeName", () => {
  it("trims and collapses spaces", () => {
    expect(normalizeName("  Juan   Pablo ")).toBe("Juan Pablo");
  });

  it("accepts exactly 20 characters", () => {
    expect(normalizeName("a".repeat(20))).toHaveLength(20);
  });

  it("rejects empty and too long names", () => {
    expect(() => normalizeName("   ")).toThrow(ValidationError);
    expect(() => normalizeName("a".repeat(21))).toThrow(ValidationError);
  });
});

describe("uniqueName", () => {
  it("keeps a free name", () => {
    expect(uniqueName("Juan", ["Ana"])).toBe("Juan");
  });

  it("adds the next free number", () => {
    expect(uniqueName("Juan", ["Juan"])).toBe("Juan 2");
    expect(uniqueName("Juan", ["Juan", "Juan 2"])).toBe("Juan 3");
  });

  it("ignores case when comparing", () => {
    expect(uniqueName("juan", ["JUAN"])).toBe("juan 2");
  });
});
