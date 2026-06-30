import { describe, expect, it } from "vitest";
import { groupBy } from "./group-by.js";

describe("groupBy", () => {
  it("groups items by the key selector", () => {
    const result = groupBy([1, 2, 3, 4, 5], (n) => n % 2);
    expect(result.get(0)).toEqual([2, 4]);
    expect(result.get(1)).toEqual([1, 3, 5]);
  });

  it("preserves insertion order within each group", () => {
    const rows = [
      { id: "a", g: "x" },
      { id: "b", g: "y" },
      { id: "c", g: "x" },
    ];
    expect(
      groupBy(rows, (r) => r.g)
        .get("x")
        ?.map((r) => r.id),
    ).toEqual(["a", "c"]);
  });

  it("returns an empty map for no items", () => {
    expect(groupBy([], (x) => x).size).toBe(0);
  });
});
