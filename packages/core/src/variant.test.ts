import { describe, expect, it } from "vitest";
import { detectVariant } from "./variant.js";

describe("detectVariant", () => {
  it("treats a clean name as studio", () => {
    expect(detectVariant("Enter Sandman")).toBe("studio");
    expect(detectVariant(null)).toBe("studio");
  });

  it("classifies recognized keywords", () => {
    expect(detectVariant("Enter Sandman (Live)")).toBe("live");
    expect(detectVariant("Hurt (Acoustic)")).toBe("acoustic");
    expect(detectVariant("Smooth Criminal (Cover)")).toBe("cover");
    expect(detectVariant("Du Hast (Remix)")).toBe("remix");
    expect(detectVariant("Cliffs of Dover (Prototype)")).toBe("prototype");
  });

  it("falls back to other for an unrecognized parenthetical", () => {
    expect(detectVariant("Master of Puppets (S&M)")).toBe("other");
    expect(detectVariant("Song (feat. Someone)")).toBe("other");
  });
});
