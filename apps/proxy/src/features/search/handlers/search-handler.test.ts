import { searchRequestSchema, searchResponseSchema } from "@fretwork/contract";
import { createMockLogger } from "@lindorm/logger/mocks/vitest";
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
    const proteus = await createMockProteusSession();
    proteus.queryBuilder.mockReturnValue({
      where: vi.fn().mockReturnThis(),
      whereRaw: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      orderByRaw: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    } as never);

    const data = searchRequestSchema.parse({ page: 2, pageSize: 10, query: "metallica" });
    const logger = createMockLogger();
    const result = await searchHandler({ data, db: proteus, logger } as never);
    if (!result?.body) throw new Error("handler returned no body");

    expect(searchResponseSchema.safeParse(result.body).success).toBe(true);
    expect(result.body).toMatchObject(emptyPage(2, 10));
    // the handler logs a contextual "why" line after resolving
    expect(logger.debug).toHaveBeenCalledWith(
      "search resolved",
      expect.objectContaining({ query: "metallica", page: 2, total: 0, returned: 0 }),
    );
  });

  it("throws when no proteus source is configured", async () => {
    const data = searchRequestSchema.parse({});
    await expect(searchHandler({ data, db: undefined } as never)).rejects.toThrow(
      /proteus/i,
    );
  });
});
