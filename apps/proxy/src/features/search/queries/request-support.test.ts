import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { assertSupportedFilters, resolveSongOrder } from "./request-support.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("resolveSongOrder", () => {
  it("defaults to relevance (chartCount DESC) when no sort is given", () => {
    expect(resolveSongOrder(req({}))).toEqual({ chartCount: "DESC" });
  });

  it("maps a native sort field + direction to its Song column", () => {
    expect(resolveSongOrder(req({ sort: { field: "name", dir: "asc" } }))).toEqual({
      name: "ASC",
    });
    expect(resolveSongOrder(req({ sort: { field: "artist", dir: "desc" } }))).toEqual({
      artistCredit: "DESC",
    });
    expect(resolveSongOrder(req({ sort: { field: "year", dir: "asc" } }))).toEqual({
      year: "ASC",
    });
  });

  it("rejects a recognized-but-unbacked sort field with a 400", () => {
    for (const field of [
      "album",
      "genre",
      "charter",
      "length",
      "maxNps",
      "modifiedTime",
    ]) {
      expect(() => resolveSongOrder(req({ sort: { field } }))).toThrow(
        /not yet supported/i,
      );
    }
  });
});

describe("assertSupportedFilters", () => {
  it("passes when neither difficulties nor setlists is set", () => {
    expect(() => assertSupportedFilters(req({ query: "x" }))).not.toThrow();
  });

  it("rejects difficulties (unbacked) with a 400", () => {
    expect(() =>
      assertSupportedFilters(req({ difficulties: { values: ["expert"] } })),
    ).toThrow(/difficulties is not yet supported/i);
  });

  it("rejects setlists (unbacked) with a 400", () => {
    expect(() => assertSupportedFilters(req({ setlists: [{ id: "set_1" }] }))).toThrow(
      /setlists is not yet supported/i,
    );
  });
});
