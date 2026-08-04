import { songsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { Album, Author, Song } from "../../../proteus/postgres/entities/index.js";
import { authorSongsRequestSchema } from "../schemas/author-songs-request.js";
import { authorSongsHandler } from "./author-songs-handler.js";

// Song-card data (charts + preview flag) has its own unit test; stub it empty so the handler's
// own EXISTS-filter / projection / ordering is what's under test here.
vi.mock("../utils/song-card-data.js", () => ({
  loadSongCardData: vi
    .fn()
    .mockResolvedValue({ chartsBySong: new Map(), hasPreview: new Set() }),
}));

/** A chainable queryBuilder stub whose getManyAndCount resolves [rows, total]. */
const makeQb = (result: [unknown[], number]) => {
  const b: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const m of ["whereRaw", "orderBy", "skip", "take"]) b[m] = vi.fn(() => b);
  b.getManyAndCount = vi.fn(async () => result);
  return b;
};

const makeCtx = async (over: {
  author?: unknown;
  albums?: unknown[];
  qbResult?: [unknown[], number];
  data?: Record<string, unknown>;
}) => {
  const authorRepo = await createMockRepository();
  authorRepo.findOne.mockResolvedValue(
    ("author" in over ? over.author : { id: "aut_1" }) as never,
  );
  const albumRepo = await createMockRepository();
  albumRepo.find.mockResolvedValue((over.albums ?? []) as never);
  const qb = makeQb(over.qbResult ?? [[], 0]);
  const proteus = await createMockProteusSession();
  proteus.repository.mockImplementation((e: unknown) =>
    e === Author ? authorRepo : e === Album ? albumRepo : authorRepo,
  );
  proteus.queryBuilder.mockReturnValue(qb as never);
  const data = authorSongsRequestSchema.parse({ authorId: "aut_1", ...over.data });
  return { ctx: { data, db: proteus } as never, qb, authorRepo };
};

describe("authorSongsHandler", () => {
  it("404s when the author is unknown", async () => {
    const { ctx } = await makeCtx({ author: null });
    await expect(authorSongsHandler(ctx)).rejects.toMatchObject({
      code: "author_not_found",
    });
  });

  it("EXISTS-filters by authorId and projects BrowseSong with album hydration", async () => {
    const { ctx, qb } = await makeCtx({
      qbResult: [
        [
          {
            id: "sng_1",
            songKey: "metallica|one",
            name: "One",
            artistCredit: "Metallica",
            albumId: "alb_1",
            year: "1988",
            artUrl: "https://files.enchor.us/md5a.jpg",
            chartCount: 12,
          },
        ],
        1,
      ],
      albums: [{ id: "alb_1", name: "...And Justice for All" }],
    });

    const result = await authorSongsHandler(ctx);
    if (!result?.body) throw new Error("no body");

    // the EXISTS predicate binds the authorId param
    expect(qb.whereRaw).toHaveBeenCalledWith(
      expect.objectContaining({ params: ["aut_1"] }),
    );
    expect(qb.whereRaw.mock.calls[0][0].sql).toMatch(
      /chart_author.*ca\.author_id = \$1/s,
    );
    // default order name ASC, with the id tiebreaker
    expect(qb.orderBy).toHaveBeenCalledWith({ name: "ASC", id: "ASC" });
    expect(result.body).toEqual({
      total: 1,
      page: 1,
      pageSize: 50,
      totalPages: 1,
      hasMore: false,
      data: [
        {
          id: "sng_1",
          songKey: "metallica|one",
          name: "One",
          artist: "Metallica",
          album: "...And Justice for All",
          year: "1988",
          artUrl: "https://files.enchor.us/md5a.jpg",
          chartCount: 12,
          hasPreview: false,
          charts: [],
        },
      ],
    });
    expect(songsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("orders by chartCount desc when asked", async () => {
    const { ctx, qb } = await makeCtx({ data: { sort: "chartCount:desc" } });
    await authorSongsHandler(ctx);
    expect(qb.orderBy).toHaveBeenCalledWith({ chartCount: "DESC", id: "ASC" });
  });
});
