import { describe, expect, it } from "vitest";
import { normalizeCharterName, splitCharters } from "./charter.js";

describe("splitCharters", () => {
  it("splits co-credits on commas", () => {
    expect(splitCharters("Neversoft, Harmonix, Justin?")).toEqual([
      "Neversoft",
      "Harmonix",
      "Justin?",
    ]);
  });

  it("splits on &, /, +, and feat./ft./vs", () => {
    expect(splitCharters("Foo & Bar")).toEqual(["Foo", "Bar"]);
    expect(splitCharters("A feat. B")).toEqual(["A", "B"]);
    expect(splitCharters("X / Y + Z")).toEqual(["X", "Y", "Z"]);
  });

  it("returns a single entry when there are no separators, and nothing for empties", () => {
    expect(splitCharters("Harmonix")).toEqual(["Harmonix"]);
    expect(splitCharters("")).toEqual([]);
    expect(splitCharters(null)).toEqual([]);
  });
});

describe("normalizeCharterName", () => {
  it("collapses casing/whitespace/diacritics for dedupe", () => {
    expect(normalizeCharterName("Neversoft ")).toBe("neversoft");
    expect(normalizeCharterName("neversoft")).toBe("neversoft");
    expect(normalizeCharterName("Béla")).toBe("bela");
  });
});
