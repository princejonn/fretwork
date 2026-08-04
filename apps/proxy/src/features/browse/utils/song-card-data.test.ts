import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import {
  Author,
  Chart,
  ChartAuthor,
  ChartDifficulty,
  ChartInstrument,
  ChartIssue,
  Difficulty,
  Instrument,
  SongLink,
} from "../../../proteus/postgres/entities/index.js";
import { loadSongCardData } from "./song-card-data.js";

type Rows = Record<string, unknown[]>;

/** A proteus session whose repositories resolve `find` from the per-entity rows table. */
const makeSource = async (rows: Rows) => {
  const repoFor = async (key: string) => {
    const repo = await createMockRepository();
    repo.find.mockResolvedValue((rows[key] ?? []) as never);
    return repo;
  };
  const byEntity = new Map<unknown, Awaited<ReturnType<typeof repoFor>>>([
    [Instrument, await repoFor("instruments")],
    [Difficulty, await repoFor("difficultyLookup")],
    [Chart, await repoFor("charts")],
    [ChartInstrument, await repoFor("chartInstruments")],
    [ChartDifficulty, await repoFor("chartDifficulties")],
    [ChartAuthor, await repoFor("chartAuthors")],
    [ChartIssue, await repoFor("chartIssues")],
    [SongLink, await repoFor("songLinks")],
    [Author, await repoFor("authors")],
  ]);
  const empty = await repoFor("__none");
  const source = await createMockProteusSession();
  source.repository.mockImplementation((e: unknown) => byEntity.get(e) ?? empty);
  return source;
};

describe("loadSongCardData", () => {
  it("short-circuits with empty maps for no song ids", async () => {
    const source = await makeSource({});
    const { chartsBySong, hasPreview } = await loadSongCardData(source as never, []);
    expect(chartsBySong.size).toBe(0);
    expect(hasPreview.size).toBe(0);
  });

  it("groups charts per song and resolves instruments, position-ordered authors, official + issues", async () => {
    const source = await makeSource({
      instruments: [
        { id: "ins_g", key: "guitar" },
        { id: "ins_d", key: "drums" },
        { id: "ins_b", key: "bass" },
      ],
      difficultyLookup: [
        { id: "dif_e", key: "easy" },
        { id: "dif_m", key: "medium" },
        { id: "dif_h", key: "hard" },
        { id: "dif_x", key: "expert" },
      ],
      charts: [
        { id: "cht_a", songId: "sng_1" },
        { id: "cht_b", songId: "sng_1" },
      ],
      chartInstruments: [
        { chartId: "cht_a", instrumentId: "ins_g", rating: 5 },
        { chartId: "cht_a", instrumentId: "ins_d", rating: 3 },
        { chartId: "cht_b", instrumentId: "ins_b", rating: null }, // unknown intensity
      ],
      // guitar charts hard+expert (given out of order → loader canonicalises to E→M→H→X); drums
      // easy-only; bass (cht_b) none charted → empty tiers
      chartDifficulties: [
        { chartId: "cht_a", instrumentId: "ins_g", difficultyId: "dif_x" },
        { chartId: "cht_a", instrumentId: "ins_g", difficultyId: "dif_h" },
        { chartId: "cht_a", instrumentId: "ins_d", difficultyId: "dif_e" },
      ],
      // deliberately out of position order — the loader must sort by position
      chartAuthors: [
        { chartId: "cht_a", authorId: "aut_charter", position: 1 },
        { chartId: "cht_a", authorId: "aut_official", position: 0 },
        { chartId: "cht_b", authorId: "aut_charter", position: 0 },
      ],
      authors: [
        { id: "aut_official", name: "Harmonix", isOfficial: true },
        { id: "aut_charter", name: "SomeCharter", isOfficial: false },
      ],
      chartIssues: [
        { chartId: "cht_a", code: "invalidChart", count: 1 }, // → error
        { chartId: "cht_a", code: "totallyUnknownCode", count: 42 }, // unmapped → info
      ],
      songLinks: [{ songId: "sng_1", previewUrl: "https://cdn/preview.m4a" }],
    });

    const { chartsBySong, hasPreview } = await loadSongCardData(source as never, [
      "sng_1",
    ]);

    const charts = chartsBySong.get("sng_1");
    expect(charts).toHaveLength(2);
    expect(charts?.[0]).toEqual({
      instruments: [
        { instrument: "guitar", difficulties: ["hard", "expert"], rating: 5 }, // canonical order
        { instrument: "drums", difficulties: ["easy"], rating: 3 },
      ],
      authors: ["Harmonix", "SomeCharter"], // position 0 first
      official: true, // a credited author is an official studio
      contentKey: expect.any(String), // rename-proof fingerprint (value covered by fingerprint tests)
      issues: [
        { severity: "error", count: 1 },
        { severity: "info", count: 42 }, // unknown code defaults to info
      ],
    });
    expect(charts?.[1]).toEqual({
      instruments: [{ instrument: "bass", difficulties: [], rating: null }], // no tiers, unknown
      authors: ["SomeCharter"],
      official: false,
      contentKey: expect.any(String),
      issues: [],
    });
    expect(hasPreview.has("sng_1")).toBe(true);
  });

  it("omits a song from hasPreview when its matched links carry no previewUrl", async () => {
    const source = await makeSource({
      charts: [{ id: "cht_x", songId: "sng_2" }],
      songLinks: [{ songId: "sng_2", previewUrl: null }],
    });
    const { hasPreview } = await loadSongCardData(source as never, ["sng_2"]);
    expect(hasPreview.has("sng_2")).toBe(false);
  });
});
