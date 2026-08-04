import { dimensionSearchRequestSchema, setlistsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";

const fetchCoverTiles = vi.fn();
vi.mock("../../../utils/setlist-cover-tiles.js", () => ({
  fetchCoverTiles: (...args: unknown[]) => fetchCoverTiles(...args),
}));

const { searchSetlistsHandler } = await import("./search-setlists-handler.js");

const makeQb = (rows: unknown[], total: number) => ({
  where: vi.fn().mockReturnThis(),
  whereRaw: vi.fn().mockReturnThis(),
  orderByRaw: vi.fn().mockReturnThis(),
  skip: vi.fn().mockReturnThis(),
  take: vi.fn().mockReturnThis(),
  getManyAndCount: vi.fn().mockResolvedValue([rows, total]),
});

const makeCtx = async (data: unknown, qb: ReturnType<typeof makeQb>) => {
  const categoryRepo = await createMockRepository();
  categoryRepo.find.mockResolvedValue([{ id: "cat_1", key: "game" }] as never);
  const roleRepo = await createMockRepository();
  roleRepo.find.mockResolvedValue([{ id: "role_1", key: "official" }] as never);

  const proteus = await createMockProteusSession();
  proteus.queryBuilder.mockReturnValue(qb as never);
  proteus.repository.mockImplementation((entity: { name: string }) =>
    entity.name === "SetlistRole" ? roleRepo : categoryRepo,
  );
  return { data: dimensionSearchRequestSchema.parse(data), db: proteus } as never;
};

describe("searchSetlistsHandler", () => {
  it("computes series and projects to the BrowseSetlist DTO", async () => {
    fetchCoverTiles.mockResolvedValue(new Map());
    const qb = makeQb(
      [
        {
          id: "set_1",
          slug: "guitar-hero-iii",
          name: "Guitar Hero III",
          categoryId: "cat_1",
          roleId: "role_1",
          artUrl: "https://cdn/box.jpg",
          songCount: 70,
          childCount: 3,
        },
      ],
      1,
    );

    const result = await searchSetlistsHandler(await makeCtx({ query: "guitar" }, qb));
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
          id: "set_1",
          slug: "guitar-hero-iii",
          name: "Guitar Hero III",
          category: "game",
          series: "guitarHero",
          role: "official",
          artUrl: "https://cdn/box.jpg",
          coverTiles: [],
          songCount: 70,
          childCount: 3,
        },
      ],
    });
    expect(setlistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("attaches collage tiles for coverless setlists and defaults a missing role to null", async () => {
    fetchCoverTiles.mockResolvedValue(new Map([["set_2", ["a.jpg", "b.jpg"]]]));
    const qb = makeQb(
      [
        {
          id: "set_2",
          slug: "my-customs",
          name: "My Customs",
          categoryId: "cat_1",
          roleId: null,
          artUrl: null,
          songCount: 12,
          childCount: 0,
        },
      ],
      1,
    );

    const result = await searchSetlistsHandler(await makeCtx({ query: "customs" }, qb));
    if (!result?.body) throw new Error("handler returned no body");

    expect(fetchCoverTiles).toHaveBeenCalledWith(expect.anything(), ["set_2"]);
    expect(result.body.data[0].coverTiles).toEqual(["a.jpg", "b.jpg"]);
    expect(result.body.data[0].role).toBeNull();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: dimensionSearchRequestSchema.parse({ query: "x" }),
      db: undefined,
    } as never;
    await expect(searchSetlistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
