import { searchRequestSchema } from "@fretwork/contract";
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

  it("difficulties (any) -> EXISTS over ChartDifficulty with resolved ids", () => {
    expect(
      buildChartFragment(req({ difficulties: { values: ["expert"] } }), keys, "c"),
    ).toEqual({
      sql: 'EXISTS (SELECT 1 FROM "ChartDifficulty" cd WHERE cd.chart_id = c.id AND cd.difficulty_id IN ($1))',
      params: ["dif_x"],
    });
  });

  it("difficulties (all) -> one EXISTS per difficulty, AND'd", () => {
    const frag = buildChartFragment(
      req({ difficulties: { values: ["expert", "hard"], mode: "all" } }),
      keys,
      "t0",
    );
    expect(frag?.params).toEqual(["dif_x", "dif_h"]);
    expect(frag?.sql).toContain("cd.difficulty_id = $1");
    expect(frag?.sql).toContain("cd.difficulty_id = $2");
    expect(frag?.sql).toContain(" AND ");
  });

  it("all-unknown difficulties -> false (no chart matches)", () => {
    expect(
      buildChartFragment(req({ difficulties: { values: ["nope"] } }), keys, "c"),
    ).toEqual({ sql: "false", params: [] });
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

  it("source (fuzzy) -> ILIKE substring on the alias column", () => {
    expect(
      buildChartFragment(req({ source: [{ value: "rock band" }] }), keys, "c"),
    ).toEqual({
      sql: "c.source ILIKE $1",
      params: ["%rock band%"],
    });
  });

  it("source (exact) -> equality on the alias column", () => {
    expect(
      buildChartFragment(
        req({ source: [{ value: "Rock Band Network", match: "exact" }] }),
        keys,
        "c",
      ),
    ).toEqual({
      sql: "c.source = $1",
      params: ["Rock Band Network"],
    });
  });

  it("source (negate) -> also matches the loose charts with no source", () => {
    expect(
      buildChartFragment(
        req({ source: [{ value: "guitar hero", negate: true }] }),
        keys,
        "c",
      ),
    ).toEqual({
      sql: "(c.source IS NULL OR NOT (c.source ILIKE $1))",
      params: ["%guitar hero%"],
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
      sql: 'EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND (c.has_lyrics = $1))',
      params: [true],
    });
  });
});
