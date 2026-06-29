import { searchRequestSchema, searchResponseSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { searchHandler } from "./search-handler.js";

describe("searchHandler (stub)", () => {
  it("returns a contract-valid empty page echoing the requested pagination", async () => {
    const data = searchRequestSchema.parse({ page: 2, pageSize: 10, query: "metallica" });
    const result = await searchHandler({ data } as never);
    if (!result) throw new Error("handler returned void");

    expect(searchResponseSchema.safeParse(result.body).success).toBe(true);
    expect(result.body).toMatchObject({
      data: [],
      total: 0,
      page: 2,
      pageSize: 10,
      totalPages: 0,
      hasMore: false,
    });
  });
});
