import { artistsRequestSchema, artistsResponseSchema } from "@fretwork/contract";
import { describe, expect, it, vi } from "vitest";
import { artistsHandler } from "./artists-handler.js";

type FindPaginated = ReturnType<typeof vi.fn>;

/** Minimal ctx: parsed request data + a proteus whose repository exposes findPaginated. */
const makeCtx = (data: unknown, findPaginated: FindPaginated) =>
  ({
    data: artistsRequestSchema.parse(data),
    proteus: { repository: () => ({ findPaginated }) },
  }) as never;

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

describe("artistsHandler", () => {
  it("defaults to songCount DESC and projects rows to the artist DTO", async () => {
    const findPaginated = vi.fn(async () =>
      page([
        // extra entity fields (version/createdAt) must be dropped by the projection
        { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34, version: 3 },
      ]),
    );

    const result = await artistsHandler(makeCtx({}, findPaginated));
    if (!result) throw new Error("handler returned void");

    expect(findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      { id: "art_1", name: "Metallica", songCount: 192, albumCount: 34 },
    ]);
    expect(artistsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("maps dir=asc + order=name to an ASC order on the chosen field", async () => {
    const findPaginated = vi.fn(async () => page([]));

    await artistsHandler(
      makeCtx({ order: "name", dir: "asc", page: 2, pageSize: 10 }, findPaginated),
    );

    expect(findPaginated).toHaveBeenCalledWith(
      {},
      { order: { name: "ASC" }, page: 2, pageSize: 10 },
    );
  });

  it("forwards proteus pagination metadata unchanged", async () => {
    const findPaginated = vi.fn(async () => ({
      data: [],
      total: 19971,
      page: 3,
      pageSize: 25,
      totalPages: 799,
      hasMore: true,
    }));

    const result = await artistsHandler(
      makeCtx({ page: 3, pageSize: 25 }, findPaginated),
    );
    if (!result) throw new Error("handler returned void");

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
    await expect(artistsHandler(ctx)).rejects.toThrow(/proteus/);
  });
});
