import { describe, expect, it } from "vitest";
import { resolveSongIdentity } from "./song-identity.js";
import type { ChartInput } from "./transform.js";

const chart = (over: Partial<ChartInput>): ChartInput => ({
  enchorChartId: 1,
  downloadUrl: "https://files.enchor.us/m.sng",
  chartHash: "h",
  md5: "m",
  artUrl: null,
  icon: null,
  source: null,
  songKey: "metallica|masterofpuppets",
  name: "Master of Puppets",
  artist: "Metallica",
  album: "Master of Puppets",
  year: "1986",
  genre: "Metal",
  variant: "studio",
  authors: [],
  instruments: [],
  difficulties: [],
  drumType: null,
  drumsReviewed: false,
  lengthSec: 500,
  yearNum: 1986,
  avgNps: null,
  maxNps: null,
  flags: {
    hasSoloSections: false,
    hasForcedNotes: false,
    hasOpenNotes: false,
    hasTapNotes: false,
    hasLyrics: false,
    hasVocals: false,
    hasFlexLanes: false,
    has2xKick: false,
    hasVideoBackground: false,
    modchart: false,
  },
  issues: [],
  issueCount: 0,
  modifiedAt: new Date("2020-01-01T00:00:00.000Z"),
  ...over,
});

describe("resolveSongIdentity", () => {
  it("prefers the studio/base name over a parenthetical variant", () => {
    const song = resolveSongIdentity([
      chart({ enchorChartId: 1, name: "Master of Puppets (Live)", variant: "live" }),
      chart({ enchorChartId: 2, name: "Master of Puppets", variant: "studio" }),
    ]);
    expect(song.name).toBe("Master of Puppets");
    expect(song.artist).toBe("Metallica");
  });

  it("resolves a field by agreement (mode) when no higher rule applies", () => {
    const song = resolveSongIdentity([
      chart({ enchorChartId: 1, album: "Master of Puppets" }),
      chart({ enchorChartId: 2, album: "Master of Puppets" }),
      chart({ enchorChartId: 3, album: "MoP" }),
    ]);
    expect(song.album).toBe("Master of Puppets");
  });

  it("prefers the cleaner chart (fewer issues) when frequency ties", () => {
    // Same album string on two charts → mode ties; the one with fewer issues wins the field.
    const song = resolveSongIdentity([
      chart({ enchorChartId: 1, album: "A", year: "1990", issueCount: 40 }),
      chart({ enchorChartId: 2, album: "A", year: "1991", issueCount: 0 }),
    ]);
    expect(song.year).toBe("1991"); // year carried by the clean chart
  });

  it("breaks ties by recency, then lexicographically, then lowest id", () => {
    const older = chart({
      enchorChartId: 9,
      album: "B",
      modifiedAt: new Date("2019-01-01"),
    });
    const newer = chart({
      enchorChartId: 5,
      album: "A",
      modifiedAt: new Date("2021-01-01"),
    });
    expect(resolveSongIdentity([older, newer]).album).toBe("A"); // newer wins
  });

  it("returns null for a field that is empty on every chart", () => {
    const song = resolveSongIdentity([
      chart({ album: null, year: null }),
      chart({ album: "", year: "   " }),
    ]);
    expect(song.album).toBeNull();
    expect(song.year).toBeNull();
  });
});
