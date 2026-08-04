import { albumsResponseSchema, dimensionSearchRequestSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { searchAlbumsHandler } from "./search-albums-handler.js";

const makeQb = (rows: unknown[], total: number) => ({
  where: vi.fn().mockReturnThis(),
  whereRaw: vi.fn().mockReturnThis(),
  orderByRaw: vi.fn().mockReturnThis(),
  skip: vi.fn().mockReturnThis(),
  take: vi.fn().mockReturnThis(),
  getManyAndCount: vi.fn().mockResolvedValue([rows, total]),
});

const makeCtx = async (
  data: unknown,
  qb: ReturnType<typeof makeQb>,
  artistRepo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.queryBuilder.mockReturnValue(qb as never);
  proteus.repository.mockReturnValue(artistRepo);
  return { data: dimensionSearchRequestSchema.parse(data), db: proteus } as never;
};

describe("searchAlbumsHandler", () => {
  it("relevance-searches, joins artist names, and projects to the BrowseAlbum DTO", async () => {
    const qb = makeQb(
      [
        {
          id: "alb_1",
          name: "Master of Puppets",
          artistId: "art_1",
          year: "1986",
          artUrl: "https://cdn/art.jpg",
          songCount: 8,
        },
      ],
      1,
    );
    const artistRepo = await createMockRepository();
    artistRepo.find.mockResolvedValue([{ id: "art_1", name: "Metallica" }] as never);

    const result = await searchAlbumsHandler(
      await makeCtx({ query: "puppets" }, qb, artistRepo),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(qb.whereRaw).toHaveBeenCalled();
    expect(qb.orderByRaw).toHaveBeenCalled();
    expect(artistRepo.find).toHaveBeenCalledWith({ id: { $in: ["art_1"] } });
    expect(result.body).toEqual({
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      hasMore: false,
      data: [
        {
          id: "alb_1",
          name: "Master of Puppets",
          artist: "Metallica",
          artistId: "art_1",
          year: "1986",
          artUrl: "https://cdn/art.jpg",
          songCount: 8,
        },
      ],
    });
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("falls back to an empty artist name when the artist is missing", async () => {
    const qb = makeQb(
      [
        {
          id: "alb_2",
          name: "Orphan",
          artistId: "art_missing",
          year: null,
          artUrl: null,
          songCount: 1,
        },
      ],
      1,
    );
    const artistRepo = await createMockRepository();
    artistRepo.find.mockResolvedValue([] as never);

    const result = await searchAlbumsHandler(
      await makeCtx({ query: "orphan" }, qb, artistRepo),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body.data[0].artist).toBe("");
  });

  it("skips the artist lookup when the page is empty", async () => {
    const qb = makeQb([], 0);
    const artistRepo = await createMockRepository();

    const result = await searchAlbumsHandler(
      await makeCtx({ query: "none" }, qb, artistRepo),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(artistRepo.find).not.toHaveBeenCalled();
    expect(result.body.data).toEqual([]);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: dimensionSearchRequestSchema.parse({ query: "x" }),
      db: undefined,
    } as never;
    await expect(searchAlbumsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
