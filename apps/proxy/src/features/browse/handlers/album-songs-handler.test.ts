import { songsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { albumSongsRequestSchema } from "../schemas/album-songs-request.js";
import { albumSongsHandler } from "./album-songs-handler.js";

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
  return { data: albumSongsRequestSchema.parse(data), proteus } as never;
};

const song = (over: Record<string, unknown> = {}) => ({
  id: "sng_1",
  songKey: "metallica|masterofpuppets",
  name: "Master of Puppets",
  artistCredit: "Metallica",
  album: { id: "alb_1", name: "Master of Puppets" },
  year: "1986",
  artUrl: "https://files.enchor.us/art.jpg",
  chartCount: 3,
  version: 2,
  ...over,
});

describe("albumSongsHandler", () => {
  it("defaults to name ASC, scopes to the album, and excludes orphan songs", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([song()]) as never);

    const result = await albumSongsHandler(makeCtx({ albumId: "alb_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { albumId: "alb_1", chartCount: { $gt: 0 } },
      { order: { name: "ASC", id: "ASC" }, relations: ["album"], page: 1, pageSize: 50 },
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
      },
    ]);
    expect(songsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: albumSongsRequestSchema.parse({ albumId: "alb_1" }),
      proteus: undefined,
    } as never;
    await expect(albumSongsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
