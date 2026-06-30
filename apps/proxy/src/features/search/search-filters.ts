import { textFilterSchema, type SearchRequest } from "@fretwork/contract";
import { isBoolean } from "@lindorm/is";
import type { z } from "zod";

type TextFilter = z.infer<typeof textFilterSchema>;

/** A loose proteus predicate (queryBuilder `.where` arg). */
export type WherePredicate = Record<string, unknown>;

// Song columns a text filter group targets. album/genre/charter live on related
// tables (chart-level / joined) and are handled separately, not here.
const SONG_TEXT_COLUMNS: Partial<
  Record<keyof NonNullable<SearchRequest["text"]>, string>
> = {
  name: "name",
  artist: "artistCredit",
  year: "year",
};

/** One text filter -> a predicate condition (fuzzy=ILIKE substring, else exact), negatable. */
const textCondition = (column: string, filter: TextFilter): WherePredicate => {
  const cond: WherePredicate =
    filter.match === "fuzzy"
      ? { [column]: { $ilike: `%${filter.value}%` } }
      : { [column]: filter.value };
  return filter.negate ? { $not: cond } : cond;
};

/**
 * Song-level WHERE predicate from the search request: the direct-column text
 * filters (name/artist/year) AND'd together, plus the free-text `query` as a
 * case-insensitive substring across name + artist. Returns `{}` when nothing
 * constrains the songs. Chart-level + related-table filters are layered on
 * separately (EXISTS) by the caller.
 */
export const buildSongWhere = (req: SearchRequest): WherePredicate => {
  const and: WherePredicate[] = [];

  for (const [key, column] of Object.entries(SONG_TEXT_COLUMNS)) {
    const filters = req.text?.[key as keyof NonNullable<SearchRequest["text"]>];
    if (filters) for (const f of filters) and.push(textCondition(column, f));
  }

  if (req.query) {
    const like = `%${req.query}%`;
    and.push({ $or: [{ name: { $ilike: like } }, { artistCredit: { $ilike: like } }] });
  }

  return and.length ? { $and: and } : {};
};

/** A raw SQL fragment with 1-based ($1, $2, …) params — proteus re-bases them. */
export type SqlFrag = { sql: string; params: unknown[] };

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
  hasIssues: "has_issues",
  hasVideoBackground: "has_video_background",
  modchart: "modchart",
};

/** Filter values are config keys; the DB stores lookup ids, so resolve key -> id. */
export type ChartFilterKeys = {
  instrument: Map<string, string>;
  drumType: Map<string, string>;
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

  if (req.instruments) {
    const ids = resolve(req.instruments.values, keys.instrument);
    if (ids.length === 0) {
      parts.push("false"); // all-unknown instruments -> no chart matches
    } else if (req.instruments.mode === "all") {
      for (const id of ids)
        parts.push(
          `EXISTS (SELECT 1 FROM "ChartInstrument" ci WHERE ci.chart_id = ${alias}.id AND ci.instrument_id = ${ph(id)})`,
        );
    } else {
      parts.push(
        `EXISTS (SELECT 1 FROM "ChartInstrument" ci WHERE ci.chart_id = ${alias}.id AND ci.instrument_id IN (${inList(ids)}))`,
      );
    }
  }

  if (req.flags) {
    const flags = req.flags as Record<string, unknown>;
    for (const [key, col] of Object.entries(FLAG_COLUMNS)) {
      if (isBoolean(flags[key])) parts.push(`${alias}.${col} = ${ph(flags[key])}`);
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

  return parts.length ? { sql: parts.join(" AND "), params } : null;
};

/** Wrap a chart fragment (alias "c") as a song-level EXISTS over the Song (`t0`). */
export const songExistsFragment = (chartFrag: SqlFrag): SqlFrag => ({
  sql: `EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND (${chartFrag.sql}))`,
  params: chartFrag.params,
});

/**
 * Song-level text filters whose values live on a related table — album/genre
 * (Song's FK) and charter (via the chart credits). Each becomes an EXISTS over
 * the Song (`t0`); negate -> NOT EXISTS. Returns null when none are set.
 */
export const buildRelatedTextFragment = (req: SearchRequest): SqlFrag | null => {
  const parts: string[] = [];
  const params: unknown[] = [];
  const nameCond = (column: string, filter: TextFilter): string => {
    if (filter.match === "fuzzy") {
      params.push(`%${filter.value}%`);
      return `${column} ILIKE $${params.length}`;
    }
    params.push(filter.value);
    return `${column} = $${params.length}`;
  };

  if (req.text?.album) {
    for (const f of req.text.album) {
      const e = `EXISTS (SELECT 1 FROM "Album" al WHERE al.id = t0.album_id AND ${nameCond("al.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }
  if (req.text?.genre) {
    for (const f of req.text.genre) {
      const e = `EXISTS (SELECT 1 FROM "Genre" g WHERE g.id = t0.genre_id AND ${nameCond("g.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }
  if (req.text?.charter) {
    for (const f of req.text.charter) {
      const e =
        `EXISTS (SELECT 1 FROM "Chart" c` +
        ` JOIN "ChartCharter" cc ON cc.chart_id = c.id` +
        ` JOIN "Charter" ch ON ch.id = cc.charter_id` +
        ` WHERE c.song_id = t0.id AND ${nameCond("ch.name", f)})`;
      parts.push(f.negate ? `NOT ${e}` : e);
    }
  }

  return parts.length ? { sql: parts.join(" AND "), params } : null;
};
