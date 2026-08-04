import { artistsResponseSchema, dimensionSearchRequestSchema } from "@fretwork/contract";
import { createMockProteusSession } from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { searchArtistsHandler } from "./search-artists-handler.js";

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

describe("searchArtistsHandler", () => {
  it("relevance-searches and projects to the BrowseArtist DTO", async () => {
    const qb = makeQb(
      [
        {
          id: "art_1",
          name: "Metallica",
          artUrl: "https://cdn/art.jpg",
          artistImageUrl: "https://cdn/img.jpg",
          songCount: 120,
          albumCount: 10,
        },
      ],
      1,
    );

    const result = await searchArtistsHandler(await makeCtx({ query: "metallica" }, qb));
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
        {
          id: "art_1",
          name: "Metallica",
          artUrl: "https://cdn/art.jpg",
          imageUrl: "https://cdn/img.jpg",
          songCount: 120,
          albumCount: 10,
        },
      ],
    });
    expect(artistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("computes hasMore / totalPages from the total and paging", async () => {
    const qb = makeQb([], 45);

    const result = await searchArtistsHandler(
      await makeCtx({ query: "a", page: 1, pageSize: 20 }, qb),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(qb.skip).toHaveBeenCalledWith(0);
    expect(qb.take).toHaveBeenCalledWith(20);
    expect(result.body.totalPages).toBe(3);
    expect(result.body.hasMore).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: dimensionSearchRequestSchema.parse({ query: "x" }),
      db: undefined,
    } as never;
    await expect(searchArtistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
