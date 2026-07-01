import { describe, expect, it } from "vitest";
import { normalizeAuthorName, splitAuthors } from "./author.js";

describe("splitAuthors", () => {
  it("splits co-credits on commas", () => {
    expect(splitAuthors("Neversoft, Harmonix, Justin?")).toEqual([
      "Neversoft",
      "Harmonix",
      "Justin?",
    ]);
  });

  it("splits on &, /, +, and feat./ft./vs", () => {
    expect(splitAuthors("Foo & Bar")).toEqual(["Foo", "Bar"]);
    expect(splitAuthors("A feat. B")).toEqual(["A", "B"]);
    expect(splitAuthors("X / Y + Z")).toEqual(["X", "Y", "Z"]);
  });

  it("returns a single entry when there are no separators, and nothing for empties", () => {
    expect(splitAuthors("Harmonix")).toEqual(["Harmonix"]);
    expect(splitAuthors("")).toEqual([]);
    expect(splitAuthors(null)).toEqual([]);
  });
});

describe("normalizeAuthorName", () => {
  it("collapses casing/whitespace/diacritics for dedupe", () => {
    expect(normalizeAuthorName("Neversoft ")).toBe("neversoft");
    expect(normalizeAuthorName("neversoft")).toBe("neversoft");
    expect(normalizeAuthorName("Béla")).toBe("bela");
  });
});
