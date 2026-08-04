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

type Repos = {
  setlist: Awaited<ReturnType<typeof createMockRepository>>;
  role: Awaited<ReturnType<typeof createMockRepository>>;
  member: Awaited<ReturnType<typeof createMockRepository>>;
  album: Awaited<ReturnType<typeof createMockRepository>>;
};

const makeCtx = async (setlistId: string, repos: Repos) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === Setlist) return repos.setlist;
    if (entity === SetlistRole) return repos.role;
    if (entity === SetlistSong) return repos.member;
    if (entity === Album) return repos.album;
    throw new Error("unexpected entity");
  });
  return { data: setlistSongsRequestSchema.parse({ setlistId }), db: proteus } as never;
};

// A matched membership (the Song rides along via the `song` relation) and an uncharted one —
// a curated tracklist row that never resolved to a catalog song (`songId: null`).
const matched = (setlistId: string, id: string, artist: string, name: string) => ({
  setlistId,
  songId: id,
  artist,
  name,
  song: {
    id,
    songKey: `${artist.toLowerCase()}|${name.toLowerCase()}`,
    albumId: id === "sng_1" ? "alb_1" : null,
    year: id === "sng_1" ? "1971" : null,
    artUrl: null,
    chartCount: 1,
  },
});
const uncharted = (setlistId: string, artist: string, name: string) => ({
  setlistId,
  songId: null,
  artist,
  name,
  song: null,
});

// `members` seeds the SetlistSong repository: `findPaginated` honours the handler's
// `setlistId: { $in }` + `songId: { $exists: true }` predicate against the seeded rows, so the
// handler's `$exists` filter is really exercised here — not just asserted on the call args.
// (The factory's old seed-data argument is gone — its first arg is now an entity constructor
// that hands back only that entity's repo, so the `song` relation cannot be seeded/hydrated
// through it; we reproduce the predicate-honouring behaviour on a bare mock instead.)
type MemberRow = { setlistId: string; songId: string | null };
const seedMembers = (
  repo: Awaited<ReturnType<typeof createMockRepository>>,
  members: MemberRow[],
) => {
  repo.findPaginated.mockImplementation((async (where: unknown, opts: unknown) => {
    const w = (where ?? {}) as {
      setlistId?: { $in?: string[] };
      songId?: { $exists?: boolean };
    };
    const o = (opts ?? {}) as { page?: number; pageSize?: number };
    const ids = w.setlistId?.$in ?? [];
    const rows = members.filter(
      (m) => ids.includes(m.setlistId) && (w.songId?.$exists ? m.songId != null : true),
    );
    return {
      data: rows,
      total: rows.length,
      page: o.page ?? 1,
      pageSize: o.pageSize ?? 50,
      totalPages: 1,
      hasMore: false,
    };
  }) as never);
};

const base = async (members: MemberRow[] = []): Promise<Repos> => {
  const role = await createMockRepository();
  role.find.mockResolvedValue([
    { id: "rol_o", key: "official", label: "Official", version: 1 },
    { id: "rol_s", key: "store", label: "Store", version: 1 },
  ] as never);
  const setlist = await createMockRepository();
  const member = await createMockRepository();
  seedMembers(member, members);
  const album = await createMockRepository();
  return {
    setlist,
    role,
    member,
    album,
  };
};

describe("setlistSongsHandler", () => {
  it("unions a parent's children, tags role, hydrates the matched Song", async () => {
    const repos = await base([
      matched("stl_o", "sng_1", "The Who", "Baba O'Riley"),
      matched("stl_s", "sng_2", "Foo", "DLC Track"),
    ]);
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
    repos.album.find.mockResolvedValue([{ id: "alb_1", name: "Who's Next" }] as never);

    const result = await setlistSongsHandler(await makeCtx("stl_rb3", repos));
    if (!result?.body) throw new Error("handler returned no body");

    // union over both child ids, matched Song loaded via the relation
    expect(repos.member.findPaginated).toHaveBeenCalledWith(
      { setlistId: { $in: ["stl_o", "stl_s"] }, songId: { $exists: true } },
      { order: { name: "ASC", id: "ASC" }, relations: ["song"], page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        name: "Baba O'Riley",
        artist: "The Who",
        matched: true,
        songId: "sng_1",
        songKey: "the who|baba o'riley",
        album: "Who's Next",
        year: "1971",
        artUrl: null,
        chartCount: 1,
        role: "official",
        hasPreview: false,
        charts: [],
      },
      {
        name: "DLC Track",
        artist: "Foo",
        matched: true,
        songId: "sng_2",
        songKey: "foo|dlc track",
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

  it("hides an uncharted entry (songId null) — on the parent-union path", async () => {
    const repos = await base([
      matched("stl_o", "sng_1", "The Who", "Baba O'Riley"),
      uncharted("stl_o", "Missing Co", "Uncharted"),
    ]);
    repos.setlist.findOne.mockResolvedValue({
      id: "stl_rb3",
      slug: "rock-band-3",
      roleId: null,
      version: 1,
    } as never);
    repos.setlist.find.mockResolvedValue([
      { id: "stl_o", parentId: "stl_rb3", roleId: "rol_o", version: 1 },
    ] as never);
    repos.album.find.mockResolvedValue([{ id: "alb_1", name: "Who's Next" }] as never);

    const result = await setlistSongsHandler(await makeCtx("stl_rb3", repos));
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body.data.map((s) => s.name)).toEqual(["Baba O'Riley"]);
    // and it must not be counted into the pagination total either
    expect(result.body.total).toBe(1);
  });

  it("hides an uncharted entry (songId null) — on the childless-leaf path", async () => {
    const repos = await base([
      uncharted("stl_csc", "Missing Co", "Uncharted"),
      matched("stl_csc", "sng_2", "Foo", "Custom Track"),
    ]);
    repos.setlist.findOne.mockResolvedValue({
      id: "stl_csc",
      slug: "custom-songs-central",
      roleId: null,
      version: 1,
    } as never);
    repos.setlist.find.mockResolvedValue([] as never);
    repos.album.find.mockResolvedValue([] as never);

    const result = await setlistSongsHandler(await makeCtx("stl_csc", repos));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repos.member.findPaginated).toHaveBeenCalledWith(
      { setlistId: { $in: ["stl_csc"] }, songId: { $exists: true } },
      { order: { name: "ASC", id: "ASC" }, relations: ["song"], page: 1, pageSize: 50 },
    );
    expect(result.body.data.map((s) => s.name)).toEqual(["Custom Track"]);
    expect(result.body.total).toBe(1);
  });

  it("throws a NotFoundError (404) when the setlist is unknown", async () => {
    const repos = await base();
    repos.setlist.findOne.mockResolvedValue(null);

    await expect(setlistSongsHandler(await makeCtx("nope", repos))).rejects.toMatchObject(
      {
        name: "NotFoundError",
        status: 404,
      },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: setlistSongsRequestSchema.parse({ setlistId: "stl_rb3" }),
      db: undefined,
    } as never;
    await expect(setlistSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
