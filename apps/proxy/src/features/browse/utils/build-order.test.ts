import type { SortTerm } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildOrder } from "./build-order.js";

const term = (field: string, dir: SortTerm["dir"] = "desc"): SortTerm => ({ field, dir });

describe("buildOrder", () => {
  it("preserves term order and maps direction, appending the id tiebreak", () => {
    const order = buildOrder([
      term("popularity"),
      term("songCount"),
      term("name", "asc"),
    ]);
    expect(Object.entries(order)).toEqual([
      ["popularity", "DESC"],
      ["songCount", "DESC"],
      ["name", "ASC"],
      ["id", "ASC"],
    ]);
  });

  it("defaults to just the tiebreak when there are no terms", () => {
    expect(buildOrder([])).toEqual({ id: "ASC" });
  });

  it("does not double-add the tiebreak when a term already sorts by it", () => {
    const order = buildOrder([term("id", "asc")], "id");
    expect(order).toEqual({ id: "ASC" });
  });

  it("honours a custom tiebreak column", () => {
    expect(buildOrder([term("name", "asc")], "displayOrder")).toEqual({
      name: "ASC",
      displayOrder: "ASC",
    });
  });
});
