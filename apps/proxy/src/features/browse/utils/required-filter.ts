import type { IProteusSession } from "@lindorm/proteus";
import type { PoolClient } from "pg";
import type { SqlFrag } from "../../search/queries/sql-fragment.js";
import { escapeLike } from "../../../utils/escape-like.js";
import { relevanceOrder } from "../../../utils/relevance-order.js";
import { textMatchWhere } from "../../../utils/text-match-where.js";

/** Splice a fragment's SQL into a running query, renumbering its 1-based `$n` placeholders to continue
 *  after `params` and appending its params. (Same technique as {@link andFragments}.) */
const spliceFrag = (fragment: SqlFrag, params: unknown[]): string => {
  const base = params.length;
  params.push(...fragment.params);
  return fragment.sql.replace(/\$(\d+)/g, (_, n) => `$${base + Number(n)}`);
};

/**
 * The "required settings" browse predicate as a song-level EXISTS over `t0` (the Song in a
 * `queryBuilder(Song)`): the song has ONE chart (SAME chart) that covers EVERY required instrument
 * AND whose PRIMARY author is one of the required authors (ANY of them). Uses the denormalized
 * `Chart.instrument_keys` (GIN `@>`) + `Chart.primary_author_id` columns, so it's an indexed row test
 * — no ChartInstrument/ChartAuthor joins. Returns null when nothing is required (caller keeps its
 * cached fast path). Instruments are config KEYS (matching the stored array); authors are ids. Params
 * are 1-based; proteus re-bases them.
 */
export const buildRequiredSongFilter = (
  requiredInstruments: string[],
  requiredAuthors: string[],
): SqlFrag | null => {
  if (requiredInstruments.length === 0 && requiredAuthors.length === 0) return null;

  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const conds = requiredChartConds(requiredInstruments, requiredAuthors, ph);
  return {
    sql: `EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND ${conds})`,
    params,
  };
};

/** The same-chart qualifying conditions on a chart aliased `c`: GIN containment of the required
 *  instrument keys + primary-author membership. At least one of the two is present (the caller only
 *  builds this when a requirement is active). */
const requiredChartConds = (
  instruments: string[],
  authors: string[],
  ph: (v: unknown) => string,
): string => {
  const parts: string[] = [];
  if (instruments.length)
    parts.push(`c.instrument_keys @> ARRAY[${instruments.map(ph).join(", ")}]::text[]`);
  if (authors.length)
    parts.push(`c.primary_author_id = ANY(ARRAY[${authors.map(ph).join(", ")}]::text[])`);
  return parts.join(" AND ");
};

/** AND several SQL fragments into one, renumbering each fragment's 1-based `$n` placeholders so the
 *  combined params line up. Null fragments are skipped; returns null when none are active. Lets a
 *  handler combine an existing raw predicate (e.g. author-songs' author EXISTS) with the required
 *  filter in a single `whereRaw`. */
export const andFragments = (...frags: Array<SqlFrag | null>): SqlFrag | null => {
  const active = frags.filter((f): f is SqlFrag => f != null);
  if (active.length === 0) return null;
  const params: unknown[] = [];
  const sqls = active.map((f) => {
    const base = params.length;
    params.push(...f.params);
    return `(${f.sql.replace(/\$(\d+)/g, (_, n) => `$${base + Number(n)}`)})`;
  });
  return { sql: sqls.join(" AND "), params };
};

/** Resolve the browse required params into the song-level filter fragment, or null when nothing is
 *  required (the handler keeps its cached fast path). No lookup needed — instruments are stored as
 *  config keys on the chart. */
export const resolveRequiredFilter = (
  requiredInstruments: string[],
  requiredAuthors: string[],
): SqlFrag | null => buildRequiredSongFilter(requiredInstruments, requiredAuthors);

export interface RequiredDimensionQuery {
  /** Dimension table, e.g. "Genre" / "Artist" / "Album" (aliased `d`). */
  table: string;
  /** The `Song` FK column pointing at the dimension, e.g. "genre_id" / "artist_id" / "album_id". */
  songFk: string;
  /** Extra dimension columns to return, `d.<col> AS <col>` (e.g. ["art_url"]). */
  columns: string[];
  /** Recomputed counts over the qualifying set — alias → aggregate SQL (e.g. { song_count:
   *  "COUNT(DISTINCT s.id)", album_count: "COUNT(DISTINCT s.album_id)" }). */
  counts: Record<string, string>;
  /** ORDER BY expression referencing a count alias or `d.<col>` (e.g. "song_count DESC, d.id ASC"). */
  orderBy: string;
  /** Optional case-insensitive name filter on `d.name`. */
  nameSearch?: string;
  /** When set, rank by relevance to this query (exact/prefix/contains/fuzzy over `d.name`) and broaden
   *  the name match to trigram-fuzzy — overrides `prefixSearch`/`nameSearch` + `orderBy`. */
  relevanceQuery?: string;
  /** A–Z prefix filter on `d.name` (`x%`, the letter bar); applied when there's no `relevanceQuery`. */
  prefixSearch?: string;
  /** Optional extra equality scope, on the dimension (`on: "d"`, the default — e.g. albums narrowed
   *  to an artist: `{ column: "artist_id", value: artistId }`) or on the joined Song (`on: "s"` — e.g.
   *  a genre's artists: `{ column: "genre_id", value: genreId, on: "s" }`). */
  scope?: { column: string; value: string; on?: "d" | "s" };
  requiredInstruments: string[]; // config keys
  requiredAuthors: string[]; // author ids
  page: number;
  pageSize: number;
}

/**
 * Run an accurate "required" dimension list (Genre/Artist/Album) as ONE raw JOIN+GROUP query via the
 * driver client (`source.client()`) — proteus's query builder can't express a raw JOIN or a
 * computed-count ORDER BY. A dimension qualifies when it has a song with a same-chart qualifying chart
 * (the indexed `instrument_keys @>` + `primary_author_id` test); its counts are recomputed over that
 * qualifying set and drive the sort. (Wrapped by the route's `useCache`, so this runs only on a miss.)
 */
export const runRequiredDimensionQuery = async (
  source: IProteusSession,
  q: RequiredDimensionQuery,
): Promise<{ rows: Array<Record<string, unknown>>; total: number }> => {
  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  const conds = requiredChartConds(q.requiredInstruments, q.requiredAuthors, ph);
  const whereParts: string[] = [];
  if (q.scope)
    whereParts.push(`${q.scope.on ?? "d"}.${q.scope.column} = ${ph(q.scope.value)}`);
  // Relevance mode fuzzy-matches the name (trigram); the letter bar is a prefix; else a substring.
  if (q.relevanceQuery)
    whereParts.push(spliceFrag(textMatchWhere(["d.name"], q.relevanceQuery), params));
  else if (q.prefixSearch)
    whereParts.push(`d.name ILIKE ${ph(`${escapeLike(q.prefixSearch)}%`)}`);
  else if (q.nameSearch)
    whereParts.push(`d.name ILIKE ${ph(`%${escapeLike(q.nameSearch)}%`)}`);
  const where = whereParts.length ? ` WHERE ${whereParts.join(" AND ")}` : "";

  const from = `FROM "${q.table}" d JOIN "Song" s ON s.${q.songFk} = d.id JOIN "Chart" c ON c.song_id = s.id AND (${conds})${where}`;
  // GROUP BY d.id (the PK) lets us select any of d's own columns by functional dependency.
  const selectCols = [
    "d.id AS id",
    "d.name AS name",
    ...q.columns.map((c) => `d.${c} AS ${c}`),
    ...Object.entries(q.counts).map(([alias, expr]) => `${expr} AS ${alias}`),
  ].join(", ");

  // Everything so far (qual + optional name) is shared with the total; ORDER/LIMIT/OFFSET come after,
  // so capture the count BEFORE splicing the relevance order's params. `song_count` is a select alias
  // present on every dimension query.
  const whereParamCount = params.length;
  const orderBy = q.relevanceQuery
    ? spliceFrag(
        relevanceOrder(["d.name"], q.relevanceQuery, "song_count DESC, d.id ASC"),
        params,
      )
    : q.orderBy;
  const sql = `SELECT ${selectCols} ${from} GROUP BY d.id ORDER BY ${orderBy} LIMIT ${ph(q.pageSize)} OFFSET ${ph((q.page - 1) * q.pageSize)}`;
  const totalSql = `SELECT COUNT(*)::int AS n FROM (SELECT d.id ${from} GROUP BY d.id) t`;

  // `source.client()` hands out ONE pooled client — run the two queries sequentially (concurrent
  // queries on one client deadlock), then release it.
  const client = await source.client<PoolClient>();
  try {
    const res = await client.query(sql, params);
    const tot = await client.query(totalSql, params.slice(0, whereParamCount));
    return { rows: res.rows, total: Number(tot.rows[0].n) };
  } finally {
    client.release();
  }
};
