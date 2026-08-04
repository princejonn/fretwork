import { genresResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { artistGenresRequestSchema } from "../schemas/artist-genres-request.js";
import { artistGenresHandler } from "./artist-genres-handler.js";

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
  return { data: artistGenresRequestSchema.parse(data), db: proteus } as never;
};

describe("artistGenresHandler", () => {
  it("queries the junction by artistId and hydrates the genre name", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([{ genreId: "gnr_1", artistId: "art_1", songCount: 12, version: 1 }]) as never,
    );
    repo.find.mockResolvedValue([
      { id: "gnr_1", name: "Thrash Metal", songCount: 9, chartCount: 40, version: 5 },
    ] as never);

    const result = await artistGenresHandler(await makeCtx({ artistId: "art_1" }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { artistId: "art_1" },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(repo.find).toHaveBeenCalledWith({ id: { $in: ["gnr_1"] } });
    // songCount is the artist-scoped 12 (junction); chartCount is the genre global 40
    expect(result.body.data).toEqual([
      { id: "gnr_1", name: "Thrash Metal", artUrl: null, songCount: 12, chartCount: 40 },
    ]);
    expect(genresResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = {
      data: artistGenresRequestSchema.parse({ artistId: "art_1" }),
      db: undefined,
    } as never;
    await expect(artistGenresHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
