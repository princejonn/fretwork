import { genresRequestSchema, genresResponseSchema } from "@fretwork/contract";
import { describe, expect, it, vi } from "vitest";
import { genresHandler } from "./genres-handler.js";

type FindPaginated = ReturnType<typeof vi.fn>;

const makeCtx = (data: unknown, findPaginated: FindPaginated) =>
  ({
    data: genresRequestSchema.parse(data),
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

describe("genresHandler", () => {
  it("defaults to songCount DESC and projects to the genre DTO", async () => {
    const findPaginated = vi.fn(async () =>
      page([
        { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143, version: 1 },
      ]),
    );

    const result = await genresHandler(makeCtx({}, findPaginated));
    if (!result) throw new Error("handler returned void");

    expect(findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143 },
    ]);
    expect(genresResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("supports ordering by chartCount asc", async () => {
    const findPaginated = vi.fn(async () => page([]));

    await genresHandler(makeCtx({ order: "chartCount", dir: "asc" }, findPaginated));

    expect(findPaginated).toHaveBeenCalledWith(
      {},
      { order: { chartCount: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: genresRequestSchema.parse({}), proteus: undefined } as never;
    await expect(genresHandler(ctx)).rejects.toThrow(/proteus/);
  });
});
