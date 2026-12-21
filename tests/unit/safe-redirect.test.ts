import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/students", "/students/123?tab=payments"])("keeps %s", (p) => {
    expect(safeRedirectPath(p)).toBe(p);
  });

  it.each([null, undefined, "", "https://evil.example", "//evil.example", "/\\evil.example", "students"])(
    "falls back for %s",
    (p) => {
      expect(safeRedirectPath(p)).toBe("/dashboard");
    },
  );
});
