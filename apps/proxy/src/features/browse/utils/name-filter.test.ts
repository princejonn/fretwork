import { describe, expect, it } from "vitest";
import { nameFilter } from "./name-filter.js";

describe("nameFilter", () => {
  it("prefixes short queries (letter-jump / autocomplete)", () => {
    expect(nameFilter("a")).toEqual({ name: { $ilike: "a%" } });
    expect(nameFilter("ab")).toEqual({ name: { $ilike: "ab%" } });
  });

  it("contains-matches longer queries", () => {
    expect(nameFilter("abba")).toEqual({ name: { $ilike: "%abba%" } });
  });

  it("escapes LIKE wildcards so user text matches literally", () => {
    expect(nameFilter("a_b")).toEqual({ name: { $ilike: "%a\\_b%" } }); // 3 chars → contains
    expect(nameFilter("50%")).toEqual({ name: { $ilike: "%50\\%%" } });
  });
});
