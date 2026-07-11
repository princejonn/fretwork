import { ISSUE_CODE_CONFIG, searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import {
  buildChartFragment,
  songExistsFragment,
  type ChartFilterKeys,
} from "./chart-fragment.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

const keys: ChartFilterKeys = {
  instrument: new Map([
    ["guitar", "ins_g"],
    ["drums", "ins_d"],
  ]),
  drumType: new Map([["pro", "dt_pro"]]),
  difficulty: new Map([
    ["expert", "dif_x"],
    ["hard", "dif_h"],
  ]),
};

describe("buildChartFragment", () => {
  it("is null when no chart-level filter is active", () => {
    expect(buildChartFragment(req({ query: "x" }), keys, "c")).toBeNull();
  });

  // instruments/difficulties/issues filter the denormalized GIN arrays on Chart (config keys / codes
  // stored verbatim → no key->id resolve): `any` → `&&` overlap, `all` → `@>` containment.
  it("instruments (any) -> && overlap on instrument_keys (keys, not ids)", () => {
    expect(
      buildChartFragment(req({ instruments: { values: ["guitar"] } }), keys, "c"),
    ).toEqual({
      sql: "c.instrument_keys && ARRAY[$1]::text[]",
      params: ["guitar"],
    });
  });

  it("instruments (all) -> @> containment on instrument_keys", () => {
    expect(
      buildChartFragment(
        req({ instruments: { values: ["guitar", "drums"], mode: "all" } }),
        keys,
        "c",
      ),
    ).toEqual({
      sql: "c.instrument_keys @> ARRAY[$1, $2]::text[]",
      params: ["guitar", "drums"],
    });
  });

  it("difficulties (any) -> && overlap on difficulty_keys", () => {
    expect(
      buildChartFragment(req({ difficulties: { values: ["expert"] } }), keys, "c"),
    ).toEqual({
      sql: "c.difficulty_keys && ARRAY[$1]::text[]",
      params: ["expert"],
    });
  });

  it("difficulties (all) -> @> containment on difficulty_keys (honours the alias)", () => {
    expect(
      buildChartFragment(
        req({ difficulties: { values: ["expert", "hard"], mode: "all" } }),
        keys,
        "t0",
      ),
    ).toEqual({
      sql: "t0.difficulty_keys @> ARRAY[$1, $2]::text[]",
      params: ["expert", "hard"],
    });
  });

  // excludeSeverities hides charts with any problem at the given levels. All three ⇒ clean charts
  // only (issue_count = 0); a subset ⇒ NOT-overlap with that severity's codes on issue_codes.
  it("excludeSeverities: all three severities -> clean charts only (issue_count = 0)", () => {
    expect(
      buildChartFragment(
        req({ excludeSeverities: ["error", "warning", "info"] }),
        keys,
        "c",
      ),
    ).toEqual({ sql: "c.issue_count = 0", params: [] });
  });

  it("excludeSeverities: a subset -> NOT-overlap with that severity's codes", () => {
    const errorCodes = ISSUE_CODE_CONFIG.filter((c) => c.severity === "error").map(
      (c) => c.code,
    );
    const frag = buildChartFragment(req({ excludeSeverities: ["error"] }), keys, "c");
    expect(frag?.params).toEqual(errorCodes);
    const placeholders = errorCodes.map((_, i) => `$${i + 1}`).join(", ");
    expect(frag?.sql).toBe(`NOT (c.issue_codes && ARRAY[${placeholders}]::text[])`);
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

  it("sources -> IN over the alias column (a chart matches any of the pack names)", () => {
    expect(
      buildChartFragment(
        req({ sources: ["Rock Band Network", "Guitar Hero II"] }),
        keys,
        "c",
      ),
    ).toEqual({
      sql: "c.source IN ($1, $2)",
      params: ["Rock Band Network", "Guitar Hero II"],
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
});

describe("songExistsFragment", () => {
  it("wraps a chart fragment as an EXISTS over t0", () => {
    const chart = buildChartFragment(req({ flags: { hasLyrics: true } }), keys, "c")!;
    expect(songExistsFragment(chart)).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "chart" c WHERE c.song_id = t0.id AND (c.has_lyrics = $1))',
      params: [true],
    });
  });
});
