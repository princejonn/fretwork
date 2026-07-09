import type { SearchRequest } from "@fretwork/contract";
import { ISSUE_CODE_CONFIG, ISSUE_SEVERITIES } from "@fretwork/contract";
import { isBoolean } from "@lindorm/is";
import type { SqlFrag } from "./sql-fragment.js";

/** Chart flag (camelCase) -> its snake_case column. */
const FLAG_COLUMNS: Record<string, string> = {
  hasSoloSections: "has_solo_sections",
  hasForcedNotes: "has_forced_notes",
  hasOpenNotes: "has_open_notes",
  hasTapNotes: "has_tap_notes",
  hasLyrics: "has_lyrics",
  hasVocals: "has_vocals",
  hasFlexLanes: "has_flex_lanes",
  has2xKick: "has2x_kick",
  hasVideoBackground: "has_video_background",
  modchart: "modchart",
};

/** Filter values are config keys; the DB stores lookup ids, so resolve key -> id. */
export type ChartFilterKeys = {
  instrument: Map<string, string>;
  drumType: Map<string, string>;
  difficulty: Map<string, string>;
};

/**
 * Chart-level filter as a SQL condition over a chart aliased `alias` ("c" inside
 * the song-level EXISTS, "t0" on the chart batch-load). Returns null when no
 * chart-level filter is active. Params are 1-based; proteus re-bases them.
 */
export const buildChartFragment = (
  req: SearchRequest,
  keys: ChartFilterKeys,
  alias: string,
): SqlFrag | null => {
  const parts: string[] = [];
  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };
  const inList = (values: unknown[]): string => values.map(ph).join(", ");
  const resolve = (values: string[], map: Map<string, string>): string[] =>
    values.map((k) => map.get(k)).filter((v): v is string => v != null);

  // Instruments/difficulties filter against the denormalized GIN arrays on Chart (config keys stored
  // verbatim, so no key->id resolve): `all` → `@>` containment, `any` → `&&` overlap. One indexed op
  // each, vs an EXISTS-per-value through the junction tables.
  if (req.instruments) {
    const arr = req.instruments.values.map(ph).join(", ");
    parts.push(
      `${alias}.instrument_keys ${req.instruments.mode === "all" ? "@>" : "&&"} ARRAY[${arr}]::text[]`,
    );
  }

  if (req.difficulties) {
    const arr = req.difficulties.values.map(ph).join(", ");
    parts.push(
      `${alias}.difficulty_keys ${req.difficulties.mode === "all" ? "@>" : "&&"} ARRAY[${arr}]::text[]`,
    );
  }

  if (req.flags) {
    const flags = req.flags as Record<string, unknown>;
    for (const [key, col] of Object.entries(FLAG_COLUMNS)) {
      if (isBoolean(flags[key])) parts.push(`${alias}.${col} = ${ph(flags[key])}`);
    }
  }

  // Chart problems: EXCLUDE charts with any problem at the given severities ("No errors / warnings /
  // info"). All three severities ⇒ clean charts only (a cheap `issue_count = 0`); a subset ⇒ NOT
  // overlapping that severity's codes on the denormalized `issue_codes` array.
  if (req.excludeSeverities?.length) {
    const excluded = new Set<string>(req.excludeSeverities);
    if (ISSUE_SEVERITIES.every((sev) => excluded.has(sev))) {
      parts.push(`${alias}.issue_count = 0`);
    } else {
      const codes = ISSUE_CODE_CONFIG.filter((c) => excluded.has(c.severity)).map(
        (c) => c.code,
      );
      if (codes.length)
        parts.push(
          `NOT (${alias}.issue_codes && ARRAY[${codes.map(ph).join(", ")}]::text[])`,
        );
    }
  }

  if (req.drumType?.length) {
    const ids = resolve(req.drumType, keys.drumType);
    parts.push(ids.length ? `${alias}.drum_type_id IN (${inList(ids)})` : "false");
  }
  if (isBoolean(req.drumsReviewed))
    parts.push(`${alias}.drums_reviewed = ${ph(req.drumsReviewed)}`);
  if (req.md5?.length) parts.push(`${alias}.md5 IN (${inList(req.md5)})`);
  if (req.chartHash?.length)
    parts.push(`${alias}.chart_hash IN (${inList(req.chartHash)})`);

  // source (pack name) — fuzzy/exact text on Chart.source; negate includes the
  // many loose charts that have no source at all.
  if (req.source) {
    for (const f of req.source) {
      const op = f.match === "fuzzy" ? "ILIKE" : "=";
      const value = f.match === "fuzzy" ? `%${f.value}%` : f.value;
      const cond = `${alias}.source ${op} ${ph(value)}`;
      parts.push(f.negate ? `(${alias}.source IS NULL OR NOT (${cond}))` : cond);
    }
  }

  const range = (
    column: string,
    r?: { min?: number | null; max?: number | null } | null,
  ): void => {
    if (!r) return;
    if (r.min != null) parts.push(`${alias}.${column} >= ${ph(r.min)}`);
    if (r.max != null) parts.push(`${alias}.${column} <= ${ph(r.max)}`);
  };
  range("length_sec", req.lengthSec);
  range("avg_nps", req.avgNps);
  range("max_nps", req.maxNps);
  range("year_num", req.year);

  // modified: ISO date range on the chart's modifiedAt (pg compares timestamp↔ISO).
  if (req.modified?.after)
    parts.push(`${alias}.modified_at >= ${ph(req.modified.after)}`);
  if (req.modified?.before)
    parts.push(`${alias}.modified_at <= ${ph(req.modified.before)}`);

  return parts.length ? { sql: parts.join(" AND "), params } : null;
};

/** Wrap a chart fragment (alias "c") as a song-level EXISTS over the Song (`t0`). */
export const songExistsFragment = (chartFrag: SqlFrag): SqlFrag => ({
  sql: `EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND (${chartFrag.sql}))`,
  params: chartFrag.params,
});
