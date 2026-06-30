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
  },
  folderIssues: [{ folderIssue: "albumArtSize" }],
  metadataIssues: [{ metadataIssue: "missingValue" }],
};

describe("toChartInput", () => {
  it("derives the full enriched chart from a single-instrument row", () => {
    const chart = toChartInput(guitarCover);
    expect(chart).not.toBeNull();
    if (!chart) return;

    expect(chart.songKey).toBe("juliocesar|backtothefuture");
    expect(chart.variant).toBe("cover");
    expect(chart.charters).toEqual(["Pix_"]);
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
    expect(chart.flags.hasIssues).toBe(true); // folder + metadata issues present
    expect(chart.flags.modchart).toBe(false);
    expect(chart.modifiedAt).toEqual(new Date("2023-03-07T22:40:09.000Z"));
    expect(chart.raw).toBe(guitarCover);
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
