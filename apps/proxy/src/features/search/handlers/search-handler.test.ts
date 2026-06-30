import { searchRequestSchema, searchResponseSchema } from "@fretwork/contract";
import { createMockProteusSession } from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { searchHandler } from "./search-handler.js";

const emptyPage = (page: number, pageSize: number) => ({
  data: [],
  total: 0,
  page,
  pageSize,
  totalPages: 0,
  hasMore: false,
});

describe("searchHandler", () => {
  it("delegates to searchSongs and returns a contract-valid envelope", async () => {
    // empty Song page -> searchSongs short-circuits to the empty envelope
    const proteus = createMockProteusSession();
    proteus.queryBuilder.mockReturnValue({
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    } as never);

    const data = searchRequestSchema.parse({ page: 2, pageSize: 10, query: "metallica" });
    const result = await searchHandler({ data, proteus } as never);
    if (!result?.body) throw new Error("handler returned no body");

    expect(searchResponseSchema.safeParse(result.body).success).toBe(true);
    expect(result.body).toMatchObject(emptyPage(2, 10));
  });

  it("returns the cached page on a hit, without querying", async () => {
    const proteus = createMockProteusSession();
    const cachedBody = { ...emptyPage(1, 25), total: 7, data: [] };
    const cache = { get: vi.fn().mockResolvedValue(cachedBody), set: vi.fn() };

    const data = searchRequestSchema.parse({ query: "metallica" });
    const result = await searchHandler({ data, proteus, cache } as never);

    expect(result?.body).toBe(cachedBody);
    expect(cache.get).toHaveBeenCalledOnce();
    expect(proteus.queryBuilder).not.toHaveBeenCalled(); // served from cache
    expect(cache.set).not.toHaveBeenCalled();
  });

  it("computes on a miss and stores the result under the page key", async () => {
    const proteus = createMockProteusSession();
    proteus.queryBuilder.mockReturnValue({
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    } as never);
    const cache = { get: vi.fn().mockResolvedValue(null), set: vi.fn() };

    const data = searchRequestSchema.parse({ page: 2, pageSize: 10, query: "x" });
    const result = await searchHandler({ data, proteus, cache } as never);
    if (!result?.body) throw new Error("handler returned no body");

    expect(cache.set).toHaveBeenCalledOnce();
    const [key, stored] = cache.set.mock.calls[0]!;
    expect(key).toMatch(/^search:/);
    expect(stored).toBe(result.body);
  });

  it("throws when no proteus source is configured", async () => {
    const data = searchRequestSchema.parse({});
    await expect(searchHandler({ data, proteus: undefined } as never)).rejects.toThrow(
      /proteus/i,
    );
  });
});
