import { genresResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { genresRequestSchema } from "../schemas/genres-request.js";
import { genresHandler } from "./genres-handler.js";

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

const makeCtx = (data: unknown, repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: genresRequestSchema.parse(data), proteus } as never;
};

describe("genresHandler", () => {
  it("defaults to songCount DESC and projects to the genre DTO", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([
        { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143, version: 1 },
      ]) as never,
    );

    const result = await genresHandler(makeCtx({}, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      { id: "gnr_1", name: "Metal", artUrl: null, songCount: 4366, chartCount: 6143 },
    ]);
    expect(genresResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("supports ordering by chartCount asc", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(makeCtx({ order: "chartCount", dir: "asc" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { chartCount: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("filters by name (case-insensitive contains) when search is given", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(makeCtx({ search: "met" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "%met%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("escapes LIKE wildcards in the search so they match literally", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(makeCtx({ search: "50%_off" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "%50\\%\\_off%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: genresRequestSchema.parse({}), proteus: undefined } as never;
    await expect(genresHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
