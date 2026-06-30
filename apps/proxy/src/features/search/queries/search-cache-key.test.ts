import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { searchCacheKey } from "./search-cache-key.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("searchCacheKey", () => {
  it("is stable for the same request", () => {
    expect(searchCacheKey(req({ query: "metallica" }))).toBe(
      searchCacheKey(req({ query: "metallica" })),
    );
  });

  it("differs by page, so each page caches as its own entry", () => {
    expect(searchCacheKey(req({ query: "x", page: 1 }))).not.toBe(
      searchCacheKey(req({ query: "x", page: 2 })),
    );
  });

  it("differs by pageSize and by filter content", () => {
    expect(searchCacheKey(req({ query: "x", pageSize: 10 }))).not.toBe(
      searchCacheKey(req({ query: "x", pageSize: 25 })),
    );
    expect(searchCacheKey(req({ query: "x" }))).not.toBe(
      searchCacheKey(req({ query: "y" })),
    );
  });

  it("is namespaced under search:", () => {
    expect(searchCacheKey(req({}))).toMatch(/^search:/);
  });
});
