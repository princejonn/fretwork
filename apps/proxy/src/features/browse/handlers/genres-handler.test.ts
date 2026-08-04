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

const makeCtx = async (
  data: unknown,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: genresRequestSchema.parse(data), db: proteus } as never;
};

describe("genresHandler", () => {
  it("defaults to songCount DESC and projects to the genre DTO", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([
        { id: "gnr_1", name: "Metal", songCount: 4366, chartCount: 6143, version: 1 },
      ]) as never,
    );

    const result = await genresHandler(await makeCtx({}, repo));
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
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(await makeCtx({ sort: "chartCount:asc" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { chartCount: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  // The A–Z letter bar is a `prefix` filter (`x%`) via the repository. Free-text relevance search is a
  // separate endpoint (`POST /v1/search/genres`), never browse.
  it("filters by name prefix (the letter bar) via the repository", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(await makeCtx({ prefix: "M" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "M%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("escapes LIKE wildcards in the prefix filter so they match literally", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await genresHandler(await makeCtx({ prefix: "50%" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "50\\%%" } },
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: genresRequestSchema.parse({}), db: undefined } as never;
    await expect(genresHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
