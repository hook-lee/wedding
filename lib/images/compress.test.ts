import { describe, it, expect } from "vitest";
import {
  fitWithin,
  shouldSkipCompression,
  UPLOAD_MAX_EDGE,
} from "./compress";

describe("fitWithin", () => {
  it("leaves an image already inside the box alone", () => {
    expect(fitWithin(1200, 800, 2048)).toEqual({
      width: 1200,
      height: 800,
      scaled: false,
    });
  });

  it("scales a landscape photo by its long edge", () => {
    expect(fitWithin(6000, 4000, 2048)).toEqual({
      width: 2048,
      height: 1365,
      scaled: true,
    });
  });

  it("scales a portrait photo by its long edge", () => {
    expect(fitWithin(4000, 6000, 2048)).toEqual({
      width: 1365,
      height: 2048,
      scaled: true,
    });
  });

  it("never returns a zero edge for an extreme panorama", () => {
    const r = fitWithin(20000, 50, 2048);
    expect(r.width).toBe(2048);
    expect(r.height).toBeGreaterThanOrEqual(1);
  });

  it("treats the exact boundary as no scaling needed", () => {
    expect(fitWithin(2048, 1000, 2048).scaled).toBe(false);
  });
});

describe("shouldSkipCompression", () => {
  const big = { size: 5 * 1024 * 1024, type: "image/jpeg" };
  const small = { size: 300 * 1024, type: "image/jpeg" };

  it("skips animated GIFs — re-encoding would freeze them", () => {
    expect(
      shouldSkipCompression({ size: 2 * 1024 * 1024, type: "image/gif" }, true),
    ).toBe(true);
  });

  it("skips a small file that needs no resizing", () => {
    expect(shouldSkipCompression(small, false)).toBe(true);
  });

  it("compresses a small file that still needs resizing", () => {
    expect(shouldSkipCompression(small, true)).toBe(false);
  });

  // The whole point: anything near the platform's request ceiling must be
  // re-encoded even when its pixel dimensions are already fine.
  it("compresses a big file even when no resizing is needed", () => {
    expect(shouldSkipCompression(big, false)).toBe(false);
  });
});

describe("UPLOAD_MAX_EDGE", () => {
  it("is the agreed 2048", () => {
    expect(UPLOAD_MAX_EDGE).toBe(2048);
  });
});
