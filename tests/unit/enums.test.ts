import { describe, expect, it } from "vitest";
import { cefrDelta, levelMatch } from "@/lib/enums";

describe("CEFR helpers", () => {
  it("measures level change", () => {
    expect(cefrDelta("A2", "B1")).toBe(1);
    expect(cefrDelta("B2", "A2")).toBe(-2);
    expect(cefrDelta("C1", "C1")).toBe(0);
  });

  it("classifies group compatibility (suggestion only)", () => {
    expect(levelMatch("B1", "B1")).toBe("same");
    expect(levelMatch("B1", "A2")).toBe("adjacent");
    expect(levelMatch("B1", "C1")).toBe("far");
    expect(levelMatch(null, "B1")).toBe("unknown");
    expect(levelMatch("B1", null)).toBe("unknown");
  });
});
