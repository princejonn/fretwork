import { artistsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { genreArtistsRequestSchema } from "../schemas/genre-artists-request.js";
import { genreArtistsHandler } from "./genre-artists-handler.js";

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
  return { data: genreArtistsRequestSchema.parse(data), db: proteus } as never;
};

describe("genreArtistsHandler", () => {
  it("orders by the genre-scoped count and hydrates the artist name", async () => {
    const repo = await createMockRepository();
    // junction page (scoped songCount), then the batched artist hydrate
    repo.findPaginated.mockResolvedValue(
      page([{ genreId: "gnr_1", artistId: "art_1", songCount: 85, version: 2 }]) as never,
    );
    repo.find.mockResolvedValue([
      {
        id: "art_1",
        name: "GaMetal",
        artistImageUrl: null,
        songCount: 999,
        albumCount: 7,
        version: 4,
      },
    ] as never);

    const result = await genreArtistsHandler(await makeCtx({ genreId: "gnr_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1" },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).toHaveBeenCalledWith({ id: { $in: ["art_1"] } });
    // songCount is the genre-scoped 85 (from the junction), not the global 999
    expect(result.body.data).toEqual([
      {
        id: "art_1",
        name: "GaMetal",
        artUrl: null,
        imageUrl: null,
        songCount: 85,
        albumCount: 7,
      },
    ]);
    expect(artistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("dir=asc flips the scoped-count order and skips hydrate on an empty page", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genreArtistsHandler(
      await makeCtx({ genreId: "gnr_1", dir: "asc", page: 2, pageSize: 10 }, repo),
    );

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { genreId: "gnr_1" },
      { order: { songCount: "ASC", id: "ASC" }, page: 2, pageSize: 10 },
    );
    expect(repo.find).not.toHaveBeenCalled();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: genreArtistsRequestSchema.parse({ genreId: "gnr_1" }),
      db: undefined,
    } as never;
    await expect(genreArtistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
