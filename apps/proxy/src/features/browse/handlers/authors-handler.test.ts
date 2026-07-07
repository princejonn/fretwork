import { authorsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { authorsRequestSchema } from "../schemas/authors-request.js";
import { authorsHandler } from "./authors-handler.js";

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
  return { data: authorsRequestSchema.parse(data), proteus } as never;
};

describe("authorsHandler", () => {
  it("defaults to chartCount DESC and projects the author DTO", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([
        { id: "aut_1", name: "Harmonix", chartCount: 3000, isOfficial: true, version: 1 },
      ]) as never,
    );

    const result = await authorsHandler(makeCtx({}, repo));
    if (!result?.body) throw new Error("no body");

    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { chartCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      { id: "aut_1", name: "Harmonix", chartCount: 3000, isOfficial: true },
    ]);
    expect(authorsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("narrows to official authors and orders by name asc", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await authorsHandler(makeCtx({ official: true, sort: "name:asc" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { isOfficial: true },
      { order: { name: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("filters by search (name contains) for the settings autocomplete", async () => {
    const repo = createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await authorsHandler(makeCtx({ search: "harm" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { name: { $ilike: "%harm%" } },
      { order: { chartCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: authorsRequestSchema.parse({}), proteus: undefined } as never;
    await expect(authorsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
