import { dimensionSearchRequestSchema, genresResponseSchema } from "@fretwork/contract";
import { createMockProteusSession } from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { searchGenresHandler } from "./search-genres-handler.js";

const makeQb = (rows: unknown[], total: number) => ({
  where: vi.fn().mockReturnThis(),
  whereRaw: vi.fn().mockReturnThis(),
  orderByRaw: vi.fn().mockReturnThis(),
  skip: vi.fn().mockReturnThis(),
  take: vi.fn().mockReturnThis(),
  getManyAndCount: vi.fn().mockResolvedValue([rows, total]),
});

const makeCtx = async (data: unknown, qb: ReturnType<typeof makeQb>) => {
  const proteus = await createMockProteusSession();
  proteus.queryBuilder.mockReturnValue(qb as never);
  return { data: dimensionSearchRequestSchema.parse(data), db: proteus } as never;
};

describe("searchGenresHandler", () => {
  it("relevance-searches and projects to the BrowseGenre DTO", async () => {
    const qb = makeQb(
      [{ id: "gnr_1", name: "Metal", artUrl: null, songCount: 4366, chartCount: 6143 }],
      1,
    );

    const result = await searchGenresHandler(await makeCtx({ query: "metal" }, qb));
    if (!result?.body) throw new Error("handler returned no body");

    expect(qb.whereRaw).toHaveBeenCalled();
    expect(qb.orderByRaw).toHaveBeenCalled();
    expect(result.body).toEqual({
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      hasMore: false,
      data: [
        { id: "gnr_1", name: "Metal", artUrl: null, songCount: 4366, chartCount: 6143 },
      ],
    });
    expect(genresResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("defaults a missing artUrl to null and computes paging", async () => {
    const qb = makeQb([{ id: "gnr_2", name: "Rock", songCount: 10, chartCount: 12 }], 41);

    const result = await searchGenresHandler(
      await makeCtx({ query: "rock", page: 2, pageSize: 20 }, qb),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(qb.skip).toHaveBeenCalledWith(20);
    expect(result.body.data[0].artUrl).toBeNull();
    expect(result.body.totalPages).toBe(3);
    expect(result.body.hasMore).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: dimensionSearchRequestSchema.parse({ query: "x" }),
      db: undefined,
    } as never;
    await expect(searchGenresHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
