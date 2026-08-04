import { albumsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { genreAlbumsRequestSchema } from "../schemas/genre-albums-request.js";
import { genreAlbumsHandler } from "./genre-albums-handler.js";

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
  return { data: genreAlbumsRequestSchema.parse(data), db: proteus } as never;
};

describe("genreAlbumsHandler", () => {
  it("orders by the genre-scoped count and hydrates album display fields", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([{ genreId: "gnr_1", albumId: "alb_1", songCount: 18, version: 1 }]) as never,
    );
    // find is called twice: first the albums (by id), then their artists (by id).
    repo.find
      .mockResolvedValueOnce([
        {
          id: "alb_1",
          name: "CD-R",
          artistId: "art_9",
          year: "2009",
          artUrl: "https://files.enchor.us/abc.jpg",
          songCount: 500,
          version: 2,
        },
      ] as never)
      .mockResolvedValueOnce([
        { id: "art_9", name: "Various Artists", version: 1 },
      ] as never);

    const result = await genreAlbumsHandler(await makeCtx({ genreId: "gnr_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1" },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).toHaveBeenCalledWith({ id: { $in: ["alb_1"] } });
    // songCount is the genre-scoped 18 (from the junction), not the global 500
    expect(result.body.data).toEqual([
      {
        id: "alb_1",
        name: "CD-R",
        artist: "Various Artists",
        artistId: "art_9",
        year: "2009",
        artUrl: "https://files.enchor.us/abc.jpg",
        songCount: 18,
      },
    ]);
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: genreAlbumsRequestSchema.parse({ genreId: "gnr_1" }),
      db: undefined,
    } as never;
    await expect(genreAlbumsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
