import { songsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { genreSongsRequestSchema } from "../schemas/genre-songs-request.js";
import { genreSongsHandler } from "./genre-songs-handler.js";

// Song-card data (charts + preview flag) has its own unit test; stub it empty so the handler's
// own projection/ordering/scoping is what's under test here.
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
  return { data: genreSongsRequestSchema.parse(data), db: proteus } as never;
};

const song = (over: Record<string, unknown> = {}) => ({
  id: "sng_1",
  songKey: "metallica|masterofpuppets",
  name: "Master of Puppets",
  artistCredit: "Metallica",
  albumId: "alb_1", // album name batch-loaded separately
  year: "1986",
  artUrl: "https://files.enchor.us/art.jpg",
  chartCount: 3,
  version: 2,
  ...over,
});

describe("genreSongsHandler", () => {
  it("defaults to chartCount DESC and batch-loads the album name", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([song()]) as never);
    repo.find.mockResolvedValue([{ id: "alb_1", name: "Master of Puppets" }] as never);

    const result = await genreSongsHandler(await makeCtx({ genreId: "gnr_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1", chartCount: { $gt: 0 } },
      { order: { chartCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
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
    ]);
    expect(songsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("maps order=name dir=asc and leaves album null when the song has none", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([song({ albumId: null, artUrl: null })]) as never,
    );

    const result = await genreSongsHandler(
      await makeCtx({ genreId: "gnr_1", sort: "name:asc" }, repo),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1", chartCount: { $gt: 0 } },
      { order: { name: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data[0]?.album).toBeNull();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: genreSongsRequestSchema.parse({ genreId: "gnr_1" }),
      db: undefined,
    } as never;
    await expect(genreSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
