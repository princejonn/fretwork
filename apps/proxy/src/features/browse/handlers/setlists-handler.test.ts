import { setlistsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  Setlist,
  SetlistCategory,
  SetlistRole,
} from "../../../proteus/postgres/entities/index.js";
import { setlistsRequestSchema } from "../schemas/setlists-request.js";
import { setlistsHandler } from "./setlists-handler.js";

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

const makeCtx = async (
  data: unknown,
  repos: {
    setlist: Awaited<ReturnType<typeof createMockRepository>>;
    category: Awaited<ReturnType<typeof createMockRepository>>;
    role: Awaited<ReturnType<typeof createMockRepository>>;
  },
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === SetlistCategory) return repos.category;
    if (entity === SetlistRole) return repos.role;
    return repos.setlist;
  });
  // Raw client for the cover-tiles query — one collage row for the coverless custom setlist.
  proteus.client.mockResolvedValue({
    query: vi.fn().mockResolvedValue({
      rows: [{ setlist_id: "stl_csc", tiles: ["c1.jpg", "c2.jpg", "c3.jpg", "c4.jpg"] }],
    }),
    release: vi.fn(),
  } as never);
  return { data: setlistsRequestSchema.parse(data), db: proteus } as never;
};

const lookups = async () => {
  const category = await createMockRepository();
  category.find.mockResolvedValue([
    { id: "cat_g", key: "game", label: "Game", version: 1 },
    { id: "cat_c", key: "custom", label: "Custom", version: 1 },
    { id: "cat_f", key: "festival", label: "Festival", version: 1 },
  ] as never);
  const role = await createMockRepository();
  role.find.mockResolvedValue([
    { id: "rol_t", key: "track", label: "Track", version: 1 },
  ] as never);
  return { category, role };
};

describe("setlistsHandler", () => {
  it("lists top-level setlists (parentId null), default displayOrder ASC, with keys resolved", async () => {
    const setlist = await createMockRepository();
    setlist.findPaginated.mockResolvedValue(
      page([
        {
          id: "stl_rb3",
          slug: "rock-band-3",
          name: "Rock Band 3",
          categoryId: "cat_g",
          roleId: null,
          artUrl: "https://cdn/covers/rock-band-3.jpg",
          songCount: 678,
          childCount: 2,
          version: 1,
        },
        {
          id: "stl_csc",
          slug: "custom-songs-central",
          name: "Custom Songs Central",
          categoryId: "cat_c",
          roleId: "rol_t",
          artUrl: null,
          songCount: 9531,
          childCount: 0,
          version: 1,
        },
      ]) as never,
    );

    const result = await setlistsHandler(
      await makeCtx({}, { setlist, ...(await lookups()) }),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(setlist.findPaginated).toHaveBeenCalledWith(
      { parentId: null, songCount: { $gt: 0 }, categoryId: { $neq: "cat_f" } },
      { order: { displayOrder: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        id: "stl_rb3",
        slug: "rock-band-3",
        name: "Rock Band 3",
        category: "game",
        series: "rockBand",
        role: null,
        artUrl: "https://cdn/covers/rock-band-3.jpg",
        coverTiles: [], // has box art → no collage tiles
        songCount: 678,
        childCount: 2,
      },
      {
        id: "stl_csc",
        slug: "custom-songs-central",
        name: "Custom Songs Central",
        category: "custom",
        series: "community",
        role: "track",
        artUrl: null,
        coverTiles: ["c1.jpg", "c2.jpg", "c3.jpg", "c4.jpg"], // coverless → collage
        songCount: 9531,
        childCount: 0,
      },
    ]);
    expect(setlistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("supports ordering by songCount desc", async () => {
    const setlist = await createMockRepository();
    setlist.findPaginated.mockResolvedValue(page([]) as never);

    await setlistsHandler(
      await makeCtx({ sort: "songCount:desc" }, { setlist, ...(await lookups()) }),
    );

    expect(setlist.findPaginated).toHaveBeenCalledWith(
      { parentId: null, songCount: { $gt: 0 }, categoryId: { $neq: "cat_f" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("scopes to a category when requested (festival page)", async () => {
    const setlist = await createMockRepository();
    setlist.findPaginated.mockResolvedValue(page([]) as never);

    await setlistsHandler(
      await makeCtx({ category: "festival" }, { setlist, ...(await lookups()) }),
    );

    expect(setlist.findPaginated).toHaveBeenCalledWith(
      { parentId: null, songCount: { $gt: 0 }, categoryId: "cat_f" },
      { order: { displayOrder: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("orders sections Guitar Hero → Rock Band → Other → Community", async () => {
    const setlist = await createMockRepository();
    const row = (id: string, name: string, categoryId: string) => ({
      id,
      slug: id,
      name,
      categoryId,
      roleId: null,
      songCount: 1,
      childCount: 1,
      version: 1,
    });
    // Deliberately out of section order in the page.
    setlist.findPaginated.mockResolvedValue(
      page([
        row("csc", "Custom Songs Central", "cat_c"),
        row("bh", "Band Hero", "cat_g"),
        row("rb3", "Rock Band 3", "cat_g"),
        row("gh2", "Guitar Hero II", "cat_g"),
      ]) as never,
    );

    const result = await setlistsHandler(
      await makeCtx({}, { setlist, ...(await lookups()) }),
    );
    if (!result?.body) throw new Error("handler returned no body");
    expect(result.body.data.map((s) => s.series)).toEqual([
      "guitarHero",
      "rockBand",
      "other",
      "community",
    ]);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: setlistsRequestSchema.parse({}), db: undefined } as never;
    await expect(setlistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
