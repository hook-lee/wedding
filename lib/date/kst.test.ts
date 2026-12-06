import { describe, it, expect } from "vitest";
import { kstDateTimeLocalToUtcIso } from "./kst";

describe("kstDateTimeLocalToUtcIso", () => {
  it("converts a complete KST datetime-local value to UTC", () => {
    expect(kstDateTimeLocalToUtcIso("2027-03-20T15:00")).toBe(
      "2027-03-20T06:00:00.000Z",
    );
  });

  it("keeps seconds when the browser supplies them", () => {
    expect(kstDateTimeLocalToUtcIso("2027-03-20T15:00:30")).toBe(
      "2027-03-20T06:00:30.000Z",
    );
  });

  // A half-filled field used to throw RangeError out of the admin's live
  // preview render, which took the whole page — and the unsaved form with
  // it — down. Every unparseable shape has to come back as null instead.
  it.each([
    ["empty", ""],
    ["date only, no time", "2027-03-20"],
    ["trailing T, time not picked yet", "2027-03-20T"],
    ["year only", "2027"],
    ["free text", "abc"],
    ["impossible month", "2027-13-40T15:00"],
    ["whitespace", "   "],
  ])("returns null for %s", (_label, value) => {
    expect(kstDateTimeLocalToUtcIso(value)).toBeNull();
  });

  it("never throws, whatever it is handed", () => {
    for (const v of ["", "x", "2027-03-20", "2027-03-20T", "99999999999999"]) {
      expect(() => kstDateTimeLocalToUtcIso(v)).not.toThrow();
    }
  });
});
