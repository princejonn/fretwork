import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import {
  buildChartFragment,
  buildRelatedTextFragment,
  buildSongWhere,
  songExistsFragment,
  type ChartFilterKeys,
} from "./search-filters.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

const keys: ChartFilterKeys = {
  instrument: new Map([
    ["guitar", "ins_g"],
    ["drums", "ins_d"],
  ]),
  drumType: new Map([["pro", "dt_pro"]]),
};

describe("buildSongWhere", () => {
  it("is empty when nothing constrains the songs", () => {
    expect(buildSongWhere(req({}))).toEqual({});
  });

  it("maps an exact name filter to a column equality", () => {
    expect(
      buildSongWhere(
        req({ text: { name: [{ value: "Master of Puppets", match: "exact" }] } }),
      ),
    ).toEqual({
      $and: [{ name: "Master of Puppets" }],
    });
  });

  it("maps a fuzzy artist filter to an ILIKE substring on artistCredit", () => {
    expect(buildSongWhere(req({ text: { artist: [{ value: "metallica" }] } }))).toEqual({
      $and: [{ artistCredit: { $ilike: "%metallica%" } }],
    });
  });

  it("negates with $not", () => {
    expect(
      buildSongWhere(
        req({ text: { name: [{ value: "live", match: "fuzzy", negate: true }] } }),
      ),
    ).toEqual({
      $and: [{ $not: { name: { $ilike: "%live%" } } }],
    });
  });

  it("ANDs multiple filters across fields", () => {
    const where = buildSongWhere(
      req({
        text: { name: [{ value: "puppets" }], year: [{ value: "1986", match: "exact" }] },
      }),
    );
    expect(where).toEqual({
      $and: [{ name: { $ilike: "%puppets%" } }, { year: "1986" }],
    });
  });

  it("maps the free-text query to an ILIKE OR across name + artistCredit", () => {
    expect(buildSongWhere(req({ query: "dragonforce" }))).toEqual({
      $and: [
        {
          $or: [
            { name: { $ilike: "%dragonforce%" } },
            { artistCredit: { $ilike: "%dragonforce%" } },
          ],
        },
      ],
    });
  });
});

describe("buildChartFragment", () => {
  it("is null when no chart-level filter is active", () => {
    expect(
      buildChartFragment(req({ text: { name: [{ value: "x" }] } }), keys, "c"),
    ).toBeNull();
  });

  it("instruments (any) -> EXISTS over ChartInstrument with resolved ids", () => {
    expect(
      buildChartFragment(req({ instruments: { values: ["guitar"] } }), keys, "c"),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "ChartInstrument" ci WHERE ci.chart_id = c.id AND ci.instrument_id IN ($1))',
      params: ["ins_g"],
    });
  });

  it("instruments (all) -> one EXISTS per instrument, AND'd", () => {
    const frag = buildChartFragment(
      req({ instruments: { values: ["guitar", "drums"], mode: "all" } }),
      keys,
      "c",
    );
    expect(frag?.params).toEqual(["ins_g", "ins_d"]);
    expect(frag?.sql).toContain("ci.instrument_id = $1");
    expect(frag?.sql).toContain("ci.instrument_id = $2");
    expect(frag?.sql).toContain(" AND ");
  });

  it("all-unknown instruments -> false (no chart matches)", () => {
    expect(
      buildChartFragment(req({ instruments: { values: ["nope"] } }), keys, "c"),
    ).toEqual({
      sql: "false",
      params: [],
    });
  });

  it("flags -> column equality on the alias", () => {
    expect(
      buildChartFragment(
        req({ flags: { hasSoloSections: true, has2xKick: false } }),
        keys,
        "t0",
      ),
    ).toEqual({
      sql: "t0.has_solo_sections = $1 AND t0.has2x_kick = $2",
      params: [true, false],
    });
  });

  it("numeric range -> >= / <= on the column", () => {
    expect(buildChartFragment(req({ avgNps: { min: 25 } }), keys, "c")).toEqual({
      sql: "c.avg_nps >= $1",
      params: [25],
    });
    expect(
      buildChartFragment(req({ lengthSec: { min: 60, max: 300 } }), keys, "c"),
    ).toEqual({
      sql: "c.length_sec >= $1 AND c.length_sec <= $2",
      params: [60, 300],
    });
  });

  it("ANDs multiple chart filters with sequential params", () => {
    const frag = buildChartFragment(
      req({ drumsReviewed: true, maxNps: { max: 40 } }),
      keys,
      "c",
    );
    expect(frag).toEqual({
      sql: "c.drums_reviewed = $1 AND c.max_nps <= $2",
      params: [true, 40],
    });
  });

  it("songExistsFragment wraps a chart fragment as an EXISTS over t0", () => {
    const chart = buildChartFragment(req({ flags: { hasLyrics: true } }), keys, "c")!;
    expect(songExistsFragment(chart)).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND (c.has_lyrics = $1))',
      params: [true],
    });
  });
});

describe("buildRelatedTextFragment", () => {
  it("is null when no album/genre/charter text filter is set", () => {
    expect(
      buildRelatedTextFragment(req({ text: { name: [{ value: "x" }] } })),
    ).toBeNull();
  });

  it("album fuzzy -> EXISTS over Album with ILIKE", () => {
    expect(
      buildRelatedTextFragment(req({ text: { album: [{ value: "puppets" }] } })),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND al.name ILIKE $1)',
      params: ["%puppets%"],
    });
  });

  it("genre exact -> EXISTS over Genre with equality", () => {
    expect(
      buildRelatedTextFragment(
        req({ text: { genre: [{ value: "Power Metal", match: "exact" }] } }),
      ),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "Genre" g WHERE g.id = t0.genre_id AND g.name = $1)',
      params: ["Power Metal"],
    });
  });

  it("charter -> EXISTS joining ChartCharter + Charter", () => {
    const frag = buildRelatedTextFragment(
      req({ text: { charter: [{ value: "harmonix" }] } }),
    );
    expect(frag?.params).toEqual(["%harmonix%"]);
    expect(frag?.sql).toContain('FROM "Chart" c');
    expect(frag?.sql).toContain('JOIN "ChartCharter" cc');
    expect(frag?.sql).toContain('JOIN "Charter" ch');
    expect(frag?.sql).toContain("c.song_id = t0.id AND ch.name ILIKE $1");
  });

  it("negate -> NOT EXISTS", () => {
    expect(
      buildRelatedTextFragment(
        req({ text: { album: [{ value: "live", negate: true }] } }),
      ),
    ).toEqual({
      sql: 'NOT EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND al.name ILIKE $1)',
      params: ["%live%"],
    });
  });

  it("ANDs album + genre with sequential params", () => {
    const frag = buildRelatedTextFragment(
      req({
        text: { album: [{ value: "a" }], genre: [{ value: "Rock", match: "exact" }] },
      }),
    );
    expect(frag?.params).toEqual(["%a%", "Rock"]);
    expect(frag?.sql).toContain("al.name ILIKE $1");
    expect(frag?.sql).toContain("g.name = $2");
    expect(frag?.sql).toContain(") AND EXISTS (");
  });
});
