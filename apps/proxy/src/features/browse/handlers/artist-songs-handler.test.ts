import { songsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { artistSongsRequestSchema } from "../schemas/artist-songs-request.js";
import { artistSongsHandler } from "./artist-songs-handler.js";

// The narrow song-card data (charts + preview flag) has its own unit test (song-card-data.test.ts);
// here it's stubbed empty so the handler's own projection/ordering/scoping is what's under test.
vi.mock("../utils/song-card-data.js", () => ({
  loadSongCardData: vi
    .fn()
    .mockResolvedValue({ chartsBySong: new Map(), hasPreview: new Set() }),
}));

const page = (data: unknown[], over: Record<string, unknown> = {}) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
  ...over,
});

const makeCtx = async (
  data: unknown,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: artistSongsRequestSchema.parse(data), db: proteus } as never;
};

const song = (over: Record<string, unknown> = {}) => ({
  id: "sng_1",
  songKey: "metallica|masterofpuppets",
  name: "Master of Puppets",
  artistCredit: "Metallica",
  albumId: "alb_1",
  year: "1986",
  artUrl: "https://files.enchor.us/art.jpg",
  chartCount: 3,
  version: 2,
  ...over,
});

describe("artistSongsHandler", () => {
  it("defaults to name ASC, scopes to the artist, excludes orphans, resolves per-row album names", async () => {
    const repo = await createMockRepository();
    // Two songs on different albums — album names resolved per-row.
    repo.findPaginated.mockResolvedValue(
      page([
        song(),
        song({
          id: "sng_2",
          songKey: "metallica|ride",
          name: "Ride the Lightning",
          albumId: "alb_2",
          year: "1984",
        }),
      ]) as never,
    );
    repo.find.mockResolvedValue([
      { id: "alb_1", name: "Master of Puppets" },
      { id: "alb_2", name: "Ride the Lightning" },
    ] as never);

    const result = await artistSongsHandler(await makeCtx({ artistId: "art_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { artistId: "art_1", chartCount: { $gt: 0 } },
      { order: { name: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).toHaveBeenCalledWith({ id: { $in: ["alb_1", "alb_2"] } });
    expect(result.body.data).toEqual([
      {
        id: "sng_1",
        songKey: "metallica|masterofpuppets",
        name: "Master of Puppets",
        artist: "Metallica",
        album: "Master of Puppets",
        year: "1986",
        artUrl: "https://files.enchor.us/art.jpg",
        chartCount: 3,
        hasPreview: false,
        charts: [],
      },
      {
        id: "sng_2",
        songKey: "metallica|ride",
        name: "Ride the Lightning",
        artist: "Metallica",
        album: "Ride the Lightning",
        year: "1984",
        artUrl: "https://files.enchor.us/art.jpg",
        chartCount: 3,
        hasPreview: false,
        charts: [],
      },
    ]);
    expect(songsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("returns a null album when the song has no album", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([song({ albumId: null })]) as never);

    const result = await artistSongsHandler(await makeCtx({ artistId: "art_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    // No album ids ⇒ no album lookup at all.
    expect(repo.find).not.toHaveBeenCalled();
    expect(result.body.data[0]?.album).toBeNull();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: artistSongsRequestSchema.parse({ artistId: "art_1" }),
      db: undefined,
    } as never;
    await expect(artistSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
