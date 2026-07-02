import { setlistsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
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

const makeCtx = (
  data: unknown,
  repos: {
    setlist: ReturnType<typeof createMockRepository>;
    category: ReturnType<typeof createMockRepository>;
    role: ReturnType<typeof createMockRepository>;
  },
) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === SetlistCategory) return repos.category;
    if (entity === SetlistRole) return repos.role;
    return repos.setlist;
  });
  return { data: setlistsRequestSchema.parse(data), proteus } as never;
};

const lookups = () => {
  const category = createMockRepository();
  category.find.mockResolvedValue([
    { id: "cat_g", key: "game", label: "Game", version: 1 },
    { id: "cat_c", key: "custom", label: "Custom", version: 1 },
  ] as never);
  const role = createMockRepository();
  role.find.mockResolvedValue([
    { id: "rol_t", key: "track", label: "Track", version: 1 },
  ] as never);
  return { category, role };
};

describe("setlistsHandler", () => {
  it("lists top-level setlists (parentId null), default displayOrder ASC, with keys resolved", async () => {
    const setlist = createMockRepository();
    setlist.findPaginated.mockResolvedValue(
      page([
        {
          id: "stl_rb3",
          slug: "rock-band-3",
          name: "Rock Band 3",
          categoryId: "cat_g",
          roleId: null,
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
          songCount: 9531,
          childCount: 0,
          version: 1,
        },
      ]) as never,
    );

    const result = await setlistsHandler(makeCtx({}, { setlist, ...lookups() }));
    if (!result?.body) throw new Error("handler returned no body");

    expect(setlist.findPaginated).toHaveBeenCalledWith(
      { parentId: null },
      { order: { displayOrder: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        id: "stl_rb3",
        slug: "rock-band-3",
        name: "Rock Band 3",
        category: "game",
        role: null,
        songCount: 678,
        childCount: 2,
      },
      {
        id: "stl_csc",
        slug: "custom-songs-central",
        name: "Custom Songs Central",
        category: "custom",
        role: "track",
        songCount: 9531,
        childCount: 0,
      },
    ]);
    expect(setlistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("supports ordering by songCount desc", async () => {
    const setlist = createMockRepository();
    setlist.findPaginated.mockResolvedValue(page([]) as never);

    await setlistsHandler(
      makeCtx({ order: "songCount", dir: "desc" }, { setlist, ...lookups() }),
    );

    expect(setlist.findPaginated).toHaveBeenCalledWith(
      { parentId: null },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: setlistsRequestSchema.parse({}), proteus: undefined } as never;
    await expect(setlistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
