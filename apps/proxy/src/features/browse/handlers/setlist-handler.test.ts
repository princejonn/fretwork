import { setlistDetailSchema } from "@fretwork/contract";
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
import { setlistRequestSchema } from "../schemas/setlist-request.js";
import { setlistHandler } from "./setlist-handler.js";

const makeCtx = async (
  setlistId: string,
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
  // Raw client for the cover-tiles query — only hit for a coverless (no box art) setlist.
  proteus.client.mockResolvedValue({
    query: vi.fn().mockResolvedValue({
      rows: [{ setlist_id: "stl_comm", tiles: ["t1.jpg", "t2.jpg"] }],
    }),
    release: vi.fn(),
  } as never);
  return { data: setlistRequestSchema.parse({ setlistId }), db: proteus } as never;
};

const lookups = async () => {
  const category = await createMockRepository();
  category.find.mockResolvedValue([
    { id: "cat_g", key: "game", label: "Game", version: 1 },
  ] as never);
  const role = await createMockRepository();
  role.find.mockResolvedValue([
    { id: "rol_o", key: "official", label: "Official", version: 1 },
    { id: "rol_s", key: "store", label: "Store", version: 1 },
  ] as never);
  return { category, role };
};

describe("setlistHandler", () => {
  it("projects the parent plus its children (role-resolved, displayOrder ASC)", async () => {
    const setlist = await createMockRepository();
    setlist.findOne.mockResolvedValue({
      id: "stl_rb3",
      slug: "rock-band-3",
      name: "Rock Band 3",
      categoryId: "cat_g",
      roleId: null,
      artUrl: "https://cdn/covers/rock-band-3.jpg",
      songCount: 678,
      childCount: 2,
      version: 1,
    } as never);
    setlist.find.mockResolvedValue([
      {
        id: "stl_rb3_o",
        slug: "rock-band-3-official",
        name: "Rock Band 3 — official",
        roleId: "rol_o",
        songCount: 88,
        version: 1,
      },
      {
        id: "stl_rb3_s",
        slug: "rock-band-3-store",
        name: "Rock Band 3 — store",
        roleId: "rol_s",
        songCount: 590,
        version: 1,
      },
    ] as never);

    const result = await setlistHandler(
      await makeCtx("stl_rb3", { setlist, ...(await lookups()) }),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(setlist.findOne).toHaveBeenCalledWith({ id: "stl_rb3" });
    expect(setlist.find).toHaveBeenCalledWith(
      { parentId: "stl_rb3" },
      { order: { displayOrder: "ASC", id: "ASC" } },
    );
    expect(result.body).toEqual({
      id: "stl_rb3",
      slug: "rock-band-3",
      name: "Rock Band 3",
      category: "game",
      series: "rockBand",
      role: null,
      artUrl: "https://cdn/covers/rock-band-3.jpg",
      coverTiles: [], // box art → no collage
      songCount: 678,
      childCount: 2,
      children: [
        {
          id: "stl_rb3_o",
          slug: "rock-band-3-official",
          name: "Rock Band 3 — official",
          role: "official",
          songCount: 88,
        },
        {
          id: "stl_rb3_s",
          slug: "rock-band-3-store",
          name: "Rock Band 3 — store",
          role: "store",
          songCount: 590,
        },
      ],
    });
    expect(setlistDetailSchema.safeParse(result.body).success).toBe(true);
  });

  it("builds collage tiles for a coverless (no box art) setlist", async () => {
    const setlist = await createMockRepository();
    setlist.findOne.mockResolvedValue({
      id: "stl_comm",
      slug: "rock-band-network",
      name: "Rock Band Network",
      categoryId: "cat_g",
      roleId: null,
      artUrl: null,
      songCount: 2010,
      childCount: 0,
      version: 1,
    } as never);
    setlist.find.mockResolvedValue([] as never);

    const result = await setlistHandler(
      await makeCtx("stl_comm", { setlist, ...(await lookups()) }),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body.artUrl).toBeNull();
    expect(result.body.coverTiles).toEqual(["t1.jpg", "t2.jpg"]);
    expect(setlistDetailSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws a NotFoundError (404) when the setlist is unknown", async () => {
    const setlist = await createMockRepository();
    setlist.findOne.mockResolvedValue(null);

    await expect(
      setlistHandler(await makeCtx("nope", { setlist, ...(await lookups()) })),
    ).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "setlist_not_found",
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { setlistId: "stl_rb3" }, db: undefined } as never;
    await expect(setlistHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
