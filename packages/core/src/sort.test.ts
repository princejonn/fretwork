import { describe, expect, it } from "vitest";
import { cycleSortTerms, type SortTerm } from "./sort.js";

const terms = (...t: SortTerm[]) => t;

describe("cycleSortTerms", () => {
  it("adds an inactive field as asc at the front (most primary)", () => {
    expect(cycleSortTerms(terms({ field: "songCount", dir: "desc" }), "name")).toEqual([
      { field: "name", dir: "asc" },
      { field: "songCount", dir: "desc" },
    ]);
  });

  it("flips asc → desc and promotes the field to the front", () => {
    expect(
      cycleSortTerms(
        terms({ field: "songCount", dir: "desc" }, { field: "name", dir: "asc" }),
        "name",
      ),
    ).toEqual([
      { field: "name", dir: "desc" },
      { field: "songCount", dir: "desc" },
    ]);
  });

  it("removes the field on the third click (desc → off)", () => {
    expect(
      cycleSortTerms(
        terms({ field: "name", dir: "desc" }, { field: "songCount", dir: "desc" }),
        "name",
      ),
    ).toEqual([{ field: "songCount", dir: "desc" }]);
  });
});
