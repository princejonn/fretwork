import { recentChartsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import { Chart, ChartAuthor } from "../../../proteus/postgres/entities/index.js";
import { recentChartsHandler } from "./recent-charts-handler.js";

// Song-card data (charts + preview flag) has its own unit test; stub it empty so the handler's
// own ordering / credit projection is what's under test here.
vi.mock("../utils/song-card-data.js", () => ({
  loadSongCardData: vi
    .fn()
    .mockResolvedValue({ chartsBySong: new Map(), hasPreview: new Set() }),
}));

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

const makeCtx = async (charts: unknown[], links: unknown[]) => {
  const chartRepo = await createMockRepository();
  chartRepo.findPaginated.mockResolvedValue(page(charts) as never);
  const linkRepo = await createMockRepository();
  linkRepo.find.mockResolvedValue(links as never);
  const proteus = await createMockProteusSession();
  proteus.repository.mockImplementation((e: unknown) =>
    e === Chart ? chartRepo : e === ChartAuthor ? linkRepo : chartRepo,
  );
  return { ctx: { data: { page: 1, pageSize: 50 }, db: proteus } as never, chartRepo };
};

describe("recentChartsHandler", () => {
  it("orders by modifiedAt DESC with the song relation, projects credits + official", async () => {
    const { ctx, chartRepo } = await makeCtx(
      [
        {
          id: "cht_1",
          downloadUrl: "https://files.enchor.us/abc.sng",
          source: "Rock Band 3",
          modifiedAt: new Date("2026-06-30T10:00:00.000Z"),
          name: null,
          artist: null,
          artUrl: "https://files.enchor.us/artChart.jpg",
          song: {
            id: "sng_queen",
            songKey: "queen|bohemianrhapsody",
            name: "Bohemian Rhapsody",
            artistCredit: "Queen",
            artUrl: "https://files.enchor.us/artSong.jpg",
          },
        },
      ],
      [
        {
          chartId: "cht_1",
          position: 1,
          author: { name: "SomeCharter", isOfficial: false },
        },
        { chartId: "cht_1", position: 0, author: { name: "Harmonix", isOfficial: true } },
      ],
    );

    const result = await recentChartsHandler(ctx);
    if (!result?.body) throw new Error("no body");

    // relation-loaded query, newest first
    expect(chartRepo.findPaginated).toHaveBeenCalledWith(
      {},
      {
        order: { modifiedAt: "DESC", id: "ASC" },
        relations: ["song"],
        page: 1,
        pageSize: 50,
      },
    );
    expect(result.body.data).toEqual([
      {
        chartId: "cht_1",
        downloadUrl: "https://files.enchor.us/abc.sng",
        source: "Rock Band 3",
        modifiedAt: "2026-06-30T10:00:00.000Z",
        songId: "sng_queen",
        songKey: "queen|bohemianrhapsody",
        name: "Bohemian Rhapsody",
        artist: "Queen",
        artUrl: "https://files.enchor.us/artChart.jpg", // chart override wins
        authors: ["Harmonix", "SomeCharter"], // position order
        official: true, // Harmonix is official
        hasPreview: false,
        charts: [],
      },
    ]);
    expect(recentChartsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("returns an empty page with no charts", async () => {
    const { ctx } = await makeCtx([], []);
    const result = await recentChartsHandler(ctx);
    expect(result?.body?.data).toEqual([]);
  });
});
