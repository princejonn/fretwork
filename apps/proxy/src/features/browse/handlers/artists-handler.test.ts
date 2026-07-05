import { artistsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { artistsRequestSchema } from "../schemas/artists-request.js";
import { artistsHandler } from "./artists-handler.js";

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
  return { data: artistsRequestSchema.parse(data), proteus } as never;
};

describe("artistsHandler", () => {
  it("defaults to songCount DESC and projects rows to the artist DTO", async () => {
    const repo = createMockRepository();
    // extra entity fields (version) must be dropped by the projection
    repo.findPaginated.mockResolvedValue(
      page([
        {
          id: "art_1",
          name: "Metallica",
          artistImageUrl: null,
          songCount: 192,
          albumCount: 34,
          version: 3,
        },
      ]) as never,
    );

    const result = await artistsHandler(makeCtx({}, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        id: "art_1",
        name: "Metallica",
        artUrl: null,
        imageUrl: null,
        songCount: 192,
        albumCount: 34,
      },
    ]);
    expect(artistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("maps dir=asc + order=name to an ASC order on the chosen field", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await artistsHandler(
      makeCtx({ order: "name", dir: "asc", page: 2, pageSize: 10 }, repo),
    );

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { name: "ASC", id: "ASC" }, page: 2, pageSize: 10 },
    );
  });

  it("forwards proteus pagination metadata unchanged", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([], {
        total: 19971,
        page: 3,
        pageSize: 25,
        totalPages: 799,
        hasMore: true,
      }) as never,
    );

    const result = await artistsHandler(makeCtx({ page: 3, pageSize: 25 }, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body).toMatchObject({
      total: 19971,
      page: 3,
      pageSize: 25,
      totalPages: 799,
      hasMore: true,
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: artistsRequestSchema.parse({}), proteus: undefined } as never;
    await expect(artistsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
