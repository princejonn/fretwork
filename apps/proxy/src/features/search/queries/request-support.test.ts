import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { resolveSongOrder } from "./request-support.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("resolveSongOrder", () => {
  it("defaults to relevance (chartCount DESC) when no sort is given", () => {
    expect(resolveSongOrder(req({}))).toEqual({ chartCount: "DESC", id: "ASC" });
  });

  it("maps every backed sort field + direction to its Song column", () => {
    expect(resolveSongOrder(req({ sort: { field: "name", dir: "asc" } }))).toEqual({
      name: "ASC",
      id: "ASC",
    });
    expect(resolveSongOrder(req({ sort: { field: "artist", dir: "desc" } }))).toEqual({
      artistCredit: "DESC",
      id: "ASC",
    });
    // year sorts on the numeric yearNum, not the free-text year
    expect(resolveSongOrder(req({ sort: { field: "year", dir: "asc" } }))).toEqual({
      yearNum: "ASC",
      id: "ASC",
    });
    // modifiedTime sorts on the denormalized lastModifiedAt (newest chart)
    expect(
      resolveSongOrder(req({ sort: { field: "modifiedTime", dir: "desc" } })),
    ).toEqual({ lastModifiedAt: "DESC", id: "ASC" });
  });

  it("the contract rejects sort fields that aren't song-level backable", () => {
    for (const field of ["album", "genre", "author", "length", "avgNps", "maxNps"]) {
      expect(searchRequestSchema.safeParse({ sort: { field } }).success).toBe(false);
    }
  });
});
