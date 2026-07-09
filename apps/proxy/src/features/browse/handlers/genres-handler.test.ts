import { genresResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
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
  return { data: genresRequestSchema.parse(data), db: proteus } as never;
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

    await genresHandler(makeCtx({ sort: "chartCount:asc" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { chartCount: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  // The A–Z letter bar is a `prefix` filter (`x%`) via the repository — distinct from the free-text
  // `search`, which ranks by relevance (the query-builder test below).
  it("filters by name prefix (the letter bar) via the repository", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(makeCtx({ prefix: "M" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "M%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("escapes LIKE wildcards in the prefix filter so they match literally", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(makeCtx({ prefix: "50%" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "50\\%%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("ranks by relevance (raw query builder) for a bare search, not the repository filter", async () => {
    const repo = createMockRepository();
    const qb = {
      whereRaw: vi.fn().mockReturnThis(),
      orderByRaw: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    };
    const proteus = createMockProteusSession();
    proteus.repository.mockReturnValue(repo);
    proteus.queryBuilder.mockReturnValue(qb as never);
    const ctx = {
      data: genresRequestSchema.parse({ search: "metal" }),
      db: proteus,
    } as never;

    await genresHandler(ctx);

    expect(qb.whereRaw).toHaveBeenCalled();
    expect(qb.orderByRaw).toHaveBeenCalled();
    expect(repo.findPaginated).not.toHaveBeenCalled();
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: genresRequestSchema.parse({}), db: undefined } as never;
    await expect(genresHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
