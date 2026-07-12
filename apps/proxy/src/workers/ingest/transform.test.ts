import { describe, expect, it } from "vitest";
import { toChartInput, type EnchorRow } from "./transform.js";

// A realistic single-guitar cover chart (mirrors a real /search/advanced row).
const guitarCover: EnchorRow = {
  chartId: 401313,
  md5: "63d3ddd5f658dc1b23bb4733169cf338",
  chartHash: "FBdA69Pd3z2cM8bGcmo2xq22ATaxvc9xrJLWsDmTCm0=",
  albumArtMd5: "d16ce5060baa57bcffcdc5f34b751cde",
  icon: "",
  name: "Back To The Future (Cover)",
  artist: "Julio César",
  album: "Unknown Album",
  genre: "Heavy Metal",
  year: "2010",
  charter: "Pix_",
  song_length: 186472,
  modifiedTime: "2023-03-07T22:40:09.000Z",
  drumsReviewed: false,
  diff_guitar: 3,
  notesData: {
    instruments: ["guitar"],
    noteCounts: [{ instrument: "guitar", difficulty: "expert", count: 455 }],
    maxNps: [{ instrument: "guitar", difficulty: "expert", nps: 9 }],
    effectiveLength: 179436.429,
    hasForcedNotes: true,
    hasOpenNotes: true,
    chartIssues: [
      {
        noteIssue: "badSustainGap",
        instrument: "guitar",
        difficulty: "expert",
        description: "[00:12.34]: The gap after this sustain is too small.",
      },
      {
        noteIssue: "badSustainGap",
        instrument: "guitar",
        difficulty: "expert",
        description: "[01:37.66]: The gap after this sustain is too small.",
      },
      {
        noteIssue: "babySustain",
        instrument: "guitar",
        difficulty: "expert",
        description: "[02:00.00]: The sustain on this note is too short.",
      },
    ],
  },
  folderIssues: [
    { folderIssue: "albumArtSize", description: "Album art is larger than 512x512." },
  ],
  metadataIssues: [
    { metadataIssue: "missingValue", description: "Metadata is missing diff_bass." },
  ],
};

describe("toChartInput", () => {
  it("derives the full enriched chart from a single-instrument row", () => {
    const chart = toChartInput(guitarCover);
    expect(chart).not.toBeNull();
    if (!chart) return;

    expect(chart.songKey).toBe("juliocesar|backtothefuture");
    expect(chart.variant).toBe("cover");
    // md5 is persisted verbatim (the download identity the desktop scanner matches on).
    expect(chart.md5).toBe("63d3ddd5f658dc1b23bb4733169cf338");
    expect(chart.authors).toEqual(["Pix_"]);
    expect(chart.instruments).toEqual([{ instrument: "guitar", rating: 3 }]);
    expect(chart.difficulties).toEqual([
      {
        instrument: "guitar",
        difficulty: "expert",
        noteCount: 455,
        maxNps: 9,
        trackHash: null,
      },
    ]);
    expect(chart.drumType).toBeNull();
    expect(chart.lengthSec).toBe(186);
    expect(chart.yearNum).toBe(2010);
    expect(chart.maxNps).toBe(9);
    expect(chart.avgNps).toBeCloseTo(2.54, 2); // 455 / 179.436s
    expect(chart.icon).toBeNull(); // "" → null
    expect(chart.flags.hasForcedNotes).toBe(true);
    expect(chart.flags.modchart).toBe(false);
    // 1 folder + 1 metadata + 2 badSustainGap + 1 babySustain occurrences
    expect(chart.issueCount).toBe(5);
    expect(chart.modifiedAt).toEqual(new Date("2023-03-07T22:40:09.000Z"));
  });

  it("aggregates issues by code — counts occurrences, keeps one stripped sample", () => {
    const chart = toChartInput(guitarCover);
    if (!chart) throw new Error("expected a chart");

    // 4 distinct codes across the three arrays (badSustainGap seen twice → one entry, count 2).
    expect(chart.issues).toHaveLength(4);

    const gap = chart.issues.find((i) => i.code === "badSustainGap");
    expect(gap).toEqual({
      code: "badSustainGap",
      group: "note",
      count: 2,
      sample: "The gap after this sustain is too small.", // [mm:ss] timestamp stripped
    });

    expect(chart.issues.find((i) => i.code === "albumArtSize")).toEqual({
      code: "albumArtSize",
      group: "folder",
      count: 1,
      sample: "Album art is larger than 512x512.",
    });
    expect(chart.issues.find((i) => i.code === "missingValue")?.group).toBe("metadata");
  });

  it("has no issues when the row's issue arrays are empty/absent", () => {
    const clean = toChartInput({
      ...guitarCover,
      folderIssues: [],
      metadataIssues: [],
      notesData: { ...guitarCover.notesData, chartIssues: [] },
    });
    expect(clean?.issueCount).toBe(0);
    expect(clean?.issues).toEqual([]);
  });

  it("maps every charted instrument to its diff_* rating and derives drum type", () => {
    const chart = toChartInput({
      ...guitarCover,
      name: "Painkiller",
      artist: "Judas Priest",
      diff_guitar: 5,
      diff_bass: 4,
      diff_drums: 6,
      pro_drums: true,
      five_lane_drums: false,
      notesData: {
        instruments: ["guitar", "bass", "drums"],
        noteCounts: [{ instrument: "drums", difficulty: "expert", count: 3000 }],
        maxNps: [{ instrument: "drums", difficulty: "expert", nps: 22 }],
        effectiveLength: 300000,
        hasFlexLanes: true,
      },
    });
    expect(chart?.variant).toBe("studio");
    expect(chart?.instruments).toEqual([
      { instrument: "guitar", rating: 5 },
      { instrument: "bass", rating: 4 },
      { instrument: "drums", rating: 6 },
    ]);
    expect(chart?.drumType).toBe("fourLanePro");
    expect(chart?.flags.hasFlexLanes).toBe(true);
  });

  it("merges noteCounts + maxNps + trackHashes into per-tier difficulties", () => {
    const chart = toChartInput({
      ...guitarCover,
      notesData: {
        instruments: ["guitar"],
        noteCounts: [
          { instrument: "guitar", difficulty: "hard", count: 300 },
          { instrument: "guitar", difficulty: "expert", count: 455 },
        ],
        maxNps: [{ instrument: "guitar", difficulty: "expert", nps: 9 }], // only expert
        trackHashes: [{ instrument: "guitar", difficulty: "hard", hash: "H" }], // only hard
        effectiveLength: 179436.429,
      },
    });
    expect(chart?.difficulties).toEqual([
      {
        instrument: "guitar",
        difficulty: "hard",
        noteCount: 300,
        maxNps: null,
        trackHash: "H",
      },
      {
        instrument: "guitar",
        difficulty: "expert",
        noteCount: 455,
        maxNps: 9,
        trackHash: null,
      },
    ]);
  });

  it("excludes 0-note tiers from difficulties (not actually charted)", () => {
    const chart = toChartInput({
      ...guitarCover,
      notesData: {
        instruments: ["guitar"],
        noteCounts: [
          { instrument: "guitar", difficulty: "easy", count: 0 }, // empty tier -> excluded
          { instrument: "guitar", difficulty: "expert", count: 455 },
        ],
        effectiveLength: 179436.429,
      },
    });
    expect(chart?.difficulties.map((d) => d.difficulty)).toEqual(["expert"]);
  });

  it("treats an unknown difficulty (-1) as a null rating", () => {
    const chart = toChartInput({
      ...guitarCover,
      diff_guitar: -1,
      notesData: { instruments: ["guitar"] },
    });
    expect(chart?.instruments).toEqual([{ instrument: "guitar", rating: null }]);
    expect(chart?.maxNps).toBeNull();
    expect(chart?.avgNps).toBeNull();
  });

  it("returns null for a degenerate songKey (no identity)", () => {
    expect(toChartInput({ ...guitarCover, artist: "♥", name: "(( ))" })).toBeNull();
  });
});
