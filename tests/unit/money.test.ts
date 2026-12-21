import { describe, expect, it } from "vitest";
import { formatMinor, parseAmountToMinor } from "@/lib/money";

describe("parseAmountToMinor", () => {
  it.each([
    ["650", 65000],
    ["650.5", 65050],
    ["650.50", 65050],
    ["650,05", 65005],
    [" 0 ", 0],
    ["0.1", 10],
  ])("parses %s", (input, expected) => {
    expect(parseAmountToMinor(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.234", "1e3", "12.", ".5"])("rejects %s", (input) => {
    expect(parseAmountToMinor(input)).toBeNull();
  });

  it("does not suffer float rounding (0.1 + 0.2 style)", () => {
    const a = parseAmountToMinor("0.1")!;
    const b = parseAmountToMinor("0.2")!;
    expect(a + b).toBe(30);
  });
});

describe("formatMinor", () => {
  it("formats whole shekels without decimals", () => {
    expect(formatMinor(65000, "en-GB")).toMatch(/650/);
    expect(formatMinor(65000, "en-GB")).not.toMatch(/\.00/);
  });

  it("formats agorot with two decimals", () => {
    expect(formatMinor(65050, "en-GB")).toMatch(/650\.50/);
  });

  it("uses Western digits in Arabic", () => {
    const text = formatMinor(65050, "ar-u-nu-latn");
    expect(text).toMatch(/650/);
    expect(text).not.toMatch(/[٠-٩]/);
  });

  it("rejects non-integer input", () => {
    expect(() => formatMinor(10.5, "en-GB")).toThrow();
  });
});
