import { setlistSongsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  Album,
  Setlist,
  SetlistRole,
  SetlistSong,
} from "../../../proteus/postgres/entities/index.js";
import { setlistSongsRequestSchema } from "../schemas/setlist-songs-request.js";
import { setlistSongsHandler } from "./setlist-songs-handler.js";

// Song-card data (charts + preview flag) has its own unit test; stub it empty so the handler's
// own union / role-tagging / matched-vs-missing hydration is what's under test here.
vi.mock("../utils/song-card-data.js", () => ({
  loadSongCardData: vi
    .fn()
    .mockResolvedValue({ chartsBySong: new Map(), hasPreview: new Set() }),
}));

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

type Repos = {
  setlist: ReturnType<typeof createMockRepository>;
  role: ReturnType<typeof createMockRepository>;
  member: ReturnType<typeof createMockRepository>;
  album: ReturnType<typeof createMockRepository>;
};

const makeCtx = (setlistId: string, repos: Repos) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === Setlist) return repos.setlist;
    if (entity === SetlistRole) return repos.role;
    if (entity === SetlistSong) return repos.member;
    if (entity === Album) return repos.album;
    throw new Error("unexpected entity");
  });
  return { data: setlistSongsRequestSchema.parse({ setlistId }), proteus } as never;
};

const base = (): Repos => {
  const role = createMockRepository();
  role.find.mockResolvedValue([
    { id: "rol_o", key: "official", label: "Official", version: 1 },
    { id: "rol_s", key: "store", label: "Store", version: 1 },
  ] as never);
  return {
    setlist: createMockRepository(),
    role,
    member: createMockRepository(),
    album: createMockRepository(),
  };
};

describe("setlistSongsHandler", () => {
  it("unions a parent's children, tags role, hydrates matched + keeps missing", async () => {
    const repos = base();
    // parent + its two children
    repos.setlist.findOne.mockResolvedValue({
      id: "stl_rb3",
      slug: "rock-band-3",
      roleId: null,
      version: 1,
    } as never);
    repos.setlist.find.mockResolvedValue([
      { id: "stl_o", parentId: "stl_rb3", roleId: "rol_o", version: 1 },
      { id: "stl_s", parentId: "stl_rb3", roleId: "rol_s", version: 1 },
    ] as never);
    repos.member.findPaginated.mockResolvedValue(
      page([
        {
          setlistId: "stl_o",
          songId: "sng_1",
          artist: "The Who",
          name: "Baba O'Riley",
          song: {
            id: "sng_1",
            songKey: "thewho|babaoriley",
            albumId: "alb_1",
            year: "1971",
            artUrl: "https://files.enchor.us/md5a.jpg",
            chartCount: 3,
          },
        },
        {
          setlistId: "stl_o",
          songId: null,
          artist: "Missing Co",
          name: "Uncharted",
          song: null,
        },
        {
          setlistId: "stl_s",
          songId: "sng_2",
          artist: "Foo",
          name: "DLC Track",
          song: {
            id: "sng_2",
            songKey: "foo|dlctrack",
            albumId: null,
            year: null,
            artUrl: null,
            chartCount: 1,
          },
        },
      ]) as never,
    );
    repos.album.find.mockResolvedValue([{ id: "alb_1", name: "Who's Next" }] as never);

    const result = await setlistSongsHandler(makeCtx("stl_rb3", repos));
    if (!result?.body) throw new Error("handler returned no body");

    // union over both child ids, matched Song loaded via the relation
    expect(repos.member.findPaginated).toHaveBeenCalledWith(
      { setlistId: { $in: ["stl_o", "stl_s"] } },
      { order: { name: "ASC", id: "ASC" }, relations: ["song"], page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        name: "Baba O'Riley",
        artist: "The Who",
        matched: true,
        songId: "sng_1",
        songKey: "thewho|babaoriley",
        album: "Who's Next",
        year: "1971",
        artUrl: "https://files.enchor.us/md5a.jpg",
        chartCount: 3,
        role: "official",
        hasPreview: false,
        charts: [],
      },
      {
        name: "Uncharted",
        artist: "Missing Co",
        matched: false,
        songId: null,
        songKey: null,
        album: null,
        year: null,
        artUrl: null,
        chartCount: 0,
        role: "official",
        hasPreview: false,
        charts: [],
      },
      {
        name: "DLC Track",
        artist: "Foo",
        matched: true,
        songId: "sng_2",
        songKey: "foo|dlctrack",
        album: null,
        year: null,
        artUrl: null,
        chartCount: 1,
        role: "store",
        hasPreview: false,
        charts: [],
      },
    ]);
    expect(setlistSongsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("reads a childless leaf's own memberships (no children)", async () => {
    const repos = base();
    repos.setlist.findOne.mockResolvedValue({
      id: "stl_csc",
      slug: "custom-songs-central",
      roleId: null,
      version: 1,
    } as never);
    repos.setlist.find.mockResolvedValue([] as never);
    repos.member.findPaginated.mockResolvedValue(page([]) as never);

    await setlistSongsHandler(makeCtx("stl_csc", repos));

    expect(repos.member.findPaginated).toHaveBeenCalledWith(
      { setlistId: { $in: ["stl_csc"] } },
      { order: { name: "ASC", id: "ASC" }, relations: ["song"], page: 1, pageSize: 50 },
    );
  });

  it("throws a NotFoundError (404) when the setlist is unknown", async () => {
    const repos = base();
    repos.setlist.findOne.mockResolvedValue(null);

    await expect(setlistSongsHandler(makeCtx("nope", repos))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: setlistSongsRequestSchema.parse({ setlistId: "stl_rb3" }),
      proteus: undefined,
    } as never;
    await expect(setlistSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
