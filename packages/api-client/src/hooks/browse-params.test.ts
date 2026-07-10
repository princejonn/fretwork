import { describe, expect, it } from "vitest";
import { browseQuery, requiredKey, requiredQuery } from "./browse-params";

describe("requiredQuery", () => {
  it("is empty when nothing is required", () => {
    expect(requiredQuery({})).toEqual({});
    expect(requiredQuery({ requiredInstruments: [], requiredAuthors: [] })).toEqual({});
  });

  it("CSV-joins each non-empty list under its camelCase key", () => {
    expect(
      requiredQuery({
        requiredInstruments: ["guitar", "drums"],
        requiredAuthors: ["aut_1"],
      }),
    ).toEqual({ requiredInstruments: "guitar,drums", requiredAuthors: "aut_1" });
  });

  it("omits a list that is empty while keeping the other", () => {
    expect(requiredQuery({ requiredInstruments: ["bass"] })).toEqual({
      requiredInstruments: "bass",
    });
  });

  it("CSV-joins the required difficulty pairs", () => {
    expect(
      requiredQuery({ requiredDifficulties: ["guitar:hard", "guitar:expert"] }),
    ).toEqual({ requiredDifficulties: "guitar:hard,guitar:expert" });
  });
});

describe("requiredKey", () => {
  it("maps empty/unset lists to null (keys identically to unfiltered)", () => {
    expect(requiredKey({})).toEqual([null, null, null]);
    expect(requiredKey({ requiredInstruments: [] })).toEqual([null, null, null]);
  });

  it("joins the values so a settings change produces a distinct key", () => {
    expect(
      requiredKey({
        requiredInstruments: ["guitar", "drums"],
        requiredAuthors: ["a"],
        requiredDifficulties: ["guitar:hard"],
      }),
    ).toEqual(["guitar,drums", "a", "guitar:hard"]);
  });
});

describe("browseQuery", () => {
  it("returns undefined when no params are set", () => {
    expect(browseQuery({})).toBeUndefined();
  });

  it("includes only the set params (page omitted when 1)", () => {
    expect(
      browseQuery({ search: "rock", sort: "songCount:desc", page: 1, pageSize: 50 }),
    ).toEqual({ query: { search: "rock", sort: "songCount:desc", pageSize: 50 } });
  });

  it("merges the required filter into the query", () => {
    expect(
      browseQuery({
        page: 2,
        requiredInstruments: ["guitar", "drums"],
        requiredAuthors: ["a"],
      }),
    ).toEqual({
      query: {
        requiredInstruments: "guitar,drums",
        requiredAuthors: "a",
        page: 2,
      },
    });
  });
});
