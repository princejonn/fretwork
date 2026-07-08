import { describe, expect, it } from "vitest";
import { membershipsDiffer } from "./build-festival.js";

describe("membershipsDiffer", () => {
  it("is false when the target equals what's stored (order-independent)", () => {
    expect(membershipsDiffer(new Set(["a", "b"]), new Set(["b", "a"]))).toBe(false);
  });

  it("is false for two empty sets (unchanged empty rotation)", () => {
    expect(membershipsDiffer(new Set(), new Set())).toBe(false);
  });

  it("is true when a song was added to the rotation", () => {
    expect(membershipsDiffer(new Set(["a", "b", "c"]), new Set(["a", "b"]))).toBe(true);
  });

  it("is true when a song rotated OUT (same size caught by content, not just count)", () => {
    expect(membershipsDiffer(new Set(["a", "c"]), new Set(["a", "b"]))).toBe(true);
  });

  it("is true when a song was removed (smaller target)", () => {
    expect(membershipsDiffer(new Set(["a"]), new Set(["a", "b"]))).toBe(true);
  });
});
