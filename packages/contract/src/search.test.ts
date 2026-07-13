import { describe, expect, it } from "vitest";
import { searchRequestSchema } from "./search-request.js";
import { searchResponseSchema, songDetailSchema } from "./search-response.js";

describe("searchRequestSchema", () => {
  it("applies defaults for an empty request", () => {
    const parsed = searchRequestSchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(25);
  });

  it("defaults dir/mode within nested filters", () => {
    const parsed = searchRequestSchema.parse({
      sort: [{ field: "modifiedTime" }],
      artistIds: ["art_metallica"],
      instruments: { values: ["guitar", "drums"] },
      modified: { after: "2026-06-01T00:00:00Z" },
    });
    expect(parsed.sort[0]?.dir).toBe("asc");
    expect(parsed.artistIds).toEqual(["art_metallica"]);
    expect(parsed.instruments?.mode).toBe("any");
  });

  it("takes an ordered multi-sort, as array or as a field:dir string", () => {
    const asArray = searchRequestSchema.parse({
      sort: [
        { field: "popularity", dir: "desc" },
        { field: "name", dir: "asc" },
      ],
    });
    expect(asArray.sort).toEqual([
      { field: "popularity", dir: "desc" },
      { field: "name", dir: "asc" },
    ]);
    // The string form (browse-style) is accepted too and parses to the same shape.
    expect(searchRequestSchema.parse({ sort: "popularity:desc,name:asc" }).sort).toEqual(
      asArray.sort,
    );
  });

  it("accepts a fully-specified request", () => {
    const result = searchRequestSchema.safeParse({
      page: 2,
      pageSize: 50,
      query: "metallica",
      drumType: ["fourLanePro"],
      flags: { hasLyrics: true, modchart: false, hasVocals: null },
      lengthSec: { min: 120, max: null },
      setlists: [{ id: "rb1", roles: ["official", "dlcPack"] }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects pageSize over 200", () => {
    expect(searchRequestSchema.safeParse({ pageSize: 201 }).success).toBe(false);
    expect(searchRequestSchema.safeParse({ pageSize: 200 }).success).toBe(true);
  });

  it("silently drops an unknown sort field rather than 400-ing the request", () => {
    const parsed = searchRequestSchema.parse({ sort: [{ field: "intensity" }] });
    expect(parsed.sort).toEqual([]); // dropped → relevance default (resolved server-side)
  });

  it("rejects a non-ISO modified date", () => {
    expect(
      searchRequestSchema.safeParse({ modified: { after: "2026-06-01" } }).success,
    ).toBe(false);
  });
});

describe("searchResponseSchema", () => {
  it("validates a song-grouped envelope", () => {
    const result = searchResponseSchema.safeParse({
      total: 1,
      page: 1,
      pageSize: 25,
      totalPages: 1,
      hasMore: false,
      data: [
        {
          id: "sng_mop",
          songKey: "metallica|masterofpuppets",
          name: "Master of Puppets",
          artist: "Metallica",
          artistId: "art_metallica",
          artistImageUrl: null,
          album: "Master of Puppets",
          albumId: "alb_mop",
          year: "1986",
          genre: "Thrash Metal",
          genreId: "gnr_thrash",
          artUrl: "https://files.enchor.us/albumart/abc.jpg",
          chartCount: 1,
          totalCharts: 9,
          setlists: [
            {
              id: "rb1",
              slug: "rock-band",
              name: "Rock Band",
              role: "official",
              artUrl: null,
              coverTiles: [],
              songCount: 84,
            },
          ],
          links: [],
          // Search results carry the NARROW card chart (instruments + authors + issue severity
          // counts) — no download urls / flags / nps; those ride song detail.
          charts: [
            {
              instruments: [
                { instrument: "guitar", difficulties: ["expert"], rating: 5 },
              ],
              authors: ["Harmonix"],
              official: true,
              contentKey: "500:9|515|guitar",
              issues: [{ severity: "info", count: 3 }],
            },
          ],
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data[0].charts[0].issues).toEqual([
        { severity: "info", count: 3 },
      ]);
      // No fat-chart fields leak onto a search result.
      expect(result.data.data[0].charts[0]).not.toHaveProperty("downloadUrl");
    }
  });
});

describe("songDetailSchema", () => {
  it("validates the full song detail with fat charts (download surface)", () => {
    const result = songDetailSchema.safeParse({
      id: "sng_mop",
      songKey: "metallica|masterofpuppets",
      name: "Master of Puppets",
      artist: "Metallica",
      artistId: "art_metallica",
      artistImageUrl: null,
      album: "Master of Puppets",
      albumId: "alb_mop",
      year: "1986",
      genre: "Thrash Metal",
      genreId: "gnr_thrash",
      artUrl: "https://files.enchor.us/albumart/abc.jpg",
      chartCount: 1,
      totalCharts: 9,
      setlists: [
        {
          id: "rb1",
          slug: "rock-band",
          name: "Rock Band",
          role: "official",
          artUrl: null,
          coverTiles: [],
          songCount: 84,
        },
      ],
      links: [],
      charts: [
        {
          id: "cht_abc",
          enchorChartId: 401313,
          // A video-background chart: the default download is the `_novideo` variant; the with-video
          // download is the plain un-suffixed URL (null for charts with no video background).
          downloadUrl: "https://files.enchor.us/m_novideo.sng",
          videoDownloadUrl: "https://files.enchor.us/m.sng",
          md5: "m",
          contentKey: "500:9|515|guitar",
          chartHash: "h",
          icon: null,
          authors: ["Harmonix"],
          official: true,
          instruments: [{ instrument: "guitar", rating: 5, difficulties: ["expert"] }],
          source: "Rock Band 1",
          variant: "studio",
          drumType: null,
          drumsReviewed: false,
          lengthSec: 515,
          yearNum: 1986,
          avgNps: 4.2,
          maxNps: 9,
          flags: {
            hasSoloSections: true,
            hasForcedNotes: false,
            hasOpenNotes: false,
            hasTapNotes: false,
            hasLyrics: true,
            hasVocals: false,
            hasFlexLanes: false,
            has2xKick: false,
            hasVideoBackground: false,
            modchart: false,
          },
          issueCount: 0,
          modifiedAt: "2026-06-28T00:00:00Z",
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.charts[0].issues).toEqual([]); // defaulted (omitted in input)
      // The default download strips the video; the opt-in with-video download is the un-suffixed URL.
      expect(result.data.charts[0].downloadUrl).toBe(
        "https://files.enchor.us/m_novideo.sng",
      );
      expect(result.data.charts[0].videoDownloadUrl).toBe(
        "https://files.enchor.us/m.sng",
      );
    }
  });
});
