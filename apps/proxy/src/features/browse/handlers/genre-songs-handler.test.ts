import { songsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { genreSongsRequestSchema } from "../schemas/genre-songs-request.js";
import { genreSongsHandler } from "./genre-songs-handler.js";

const page = (data: unknown[], over: Record<string, unknown> = {}) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
  ...over,
});

const makeCtx = (data: unknown, repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: genreSongsRequestSchema.parse(data), proteus } as never;
};

const song = (over: Record<string, unknown> = {}) => ({
  songKey: "metallica|masterofpuppets",
  name: "Master of Puppets",
  artistCredit: "Metallica",
  albumId: "alb_1",
  year: "1986",
  albumArtMd5: "art",
  chartCount: 3,
  version: 2,
  ...over,
});

describe("genreSongsHandler", () => {
  it("defaults to chartCount DESC and hydrates the album name", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([song()]) as never);
    repo.find.mockResolvedValue([
      { id: "alb_1", name: "Master of Puppets", version: 1 },
    ] as never);

    const result = await genreSongsHandler(makeCtx({ genreId: "gnr_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1" },
      { order: { chartCount: "DESC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).toHaveBeenCalledWith({ id: { $in: ["alb_1"] } });
    expect(result.body.data).toEqual([
      {
        songKey: "metallica|masterofpuppets",
        name: "Master of Puppets",
        artist: "Metallica",
        album: "Master of Puppets",
        year: "1986",
        albumArtMd5: "art",
        chartCount: 3,
      },
    ]);
    expect(songsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("maps order=name dir=asc and leaves album null + skips hydrate when albumless", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([song({ albumId: null, albumArtMd5: null })]) as never,
    );

    const result = await genreSongsHandler(
      makeCtx({ genreId: "gnr_1", order: "name", dir: "asc" }, repo),
    );
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1" },
      { order: { name: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).not.toHaveBeenCalled();
    expect(result.body.data[0]?.album).toBeNull();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: genreSongsRequestSchema.parse({ genreId: "gnr_1" }),
      proteus: undefined,
    } as never;
    await expect(genreSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
