import type { SongChart, SongDetail } from "@fretwork/contract";
import { describe, expect, it, vi } from "vitest";
import { songsByIds } from "../queries/songs-by-ids.js";
import { songChartsHandler } from "./song-charts-handler.js";

// The batch projection has its own coverage (project-songs); here it's mocked so the handler's own
// id/name/artist/charts slicing + unknown-id omission is what's under test.
vi.mock("../queries/songs-by-ids.js", () => ({ songsByIds: vi.fn() }));

const chart = (over: Partial<SongChart> = {}): SongChart =>
  ({
    id: "cht_1",
    enchorChartId: 42,
    downloadUrl: "https://files.enchor.us/cht_1.sng",
    md5: "abc123",
    contentKey: "guitar:expert:100:5|len:180",
    chartHash: "hash1",
    icon: null,
    authors: ["Charter"],
    official: false,
    instruments: [],
    source: null,
    variant: "default",
    drumType: null,
    drumsReviewed: false,
    lengthSec: 180,
    yearNum: 1986,
    avgNps: 4,
    maxNps: 8,
    flags: {},
    issueCount: 0,
    issues: [],
    modifiedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  }) as SongChart;

const detail = (over: Partial<SongDetail> = {}): SongDetail =>
  ({
    id: "sng_1",
    songKey: "metallica|masterofpuppets",
    name: "Master of Puppets",
    artist: "Metallica",
    artistId: "art_1",
    artistImageUrl: null,
    album: "Master of Puppets",
    albumId: "alb_1",
    year: "1986",
    genre: "Metal",
    genreId: "gen_1",
    artUrl: null,
    chartCount: 1,
    totalCharts: 1,
    setlists: [],
    links: [],
    hasPreview: false,
    charts: [chart()],
    ...over,
  }) as SongDetail;

const makeCtx = (ids: string[]) => ({ data: { ids }, db: {} }) as never;

describe("songChartsHandler", () => {
  it("returns {id,name,artist,charts} per found song, charts carrying downloadUrl", async () => {
    vi.mocked(songsByIds).mockResolvedValue([
      detail(),
      detail({ id: "sng_2", name: "Battery", charts: [chart({ id: "cht_2" })] }),
    ]);

    const result = await songChartsHandler(makeCtx(["sng_1", "sng_2"]));
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body).toEqual([
      {
        id: "sng_1",
        name: "Master of Puppets",
        artist: "Metallica",
        charts: [chart()],
      },
      {
        id: "sng_2",
        name: "Battery",
        artist: "Metallica",
        charts: [chart({ id: "cht_2" })],
      },
    ]);
    // The tight slice drops song-level fields but keeps the full chart (download URL rides along).
    expect(result.body[0]).not.toHaveProperty("songKey");
    expect(result.body[0]?.charts[0]?.downloadUrl).toBe(
      "https://files.enchor.us/cht_1.sng",
    );
  });

  it("omits unknown ids (found songs only, no error)", async () => {
    // Only sng_1 exists; sng_missing is simply absent from the projection.
    vi.mocked(songsByIds).mockResolvedValue([detail()]);

    const result = await songChartsHandler(makeCtx(["sng_1", "sng_missing"]));
    if (!result?.body) throw new Error("handler returned no body");

    expect(songsByIds).toHaveBeenCalledWith({}, ["sng_1", "sng_missing"]);
    expect(result.body).toHaveLength(1);
    expect(result.body.map((s) => s.id)).toEqual(["sng_1"]);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { ids: ["sng_1"] }, db: undefined } as never;
    await expect(songChartsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
