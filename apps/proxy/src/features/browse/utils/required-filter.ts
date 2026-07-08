import type { IProteusSession } from "@lindorm/proteus";
import { loadLookups } from "../../search/queries/project-songs.js";
import type { SqlFrag } from "../../search/queries/sql-fragment.js";

/**
 * The "required settings" browse predicate as a song-level EXISTS over `t0` (the Song in a
 * `queryBuilder(Song)`): the song has ONE chart (SAME chart) that covers EVERY required instrument
 * AND whose PRIMARY author (position 0) is one of the required authors (ANY of them). Returns null
 * when nothing is required (the caller keeps its cached fast path). Instruments are already resolved
 * to ids; authors are ids. Params are 1-based; proteus re-bases them.
 */
export const buildRequiredSongFilter = (
  requiredInstrumentIds: string[],
  requiredAuthorIds: string[],
): SqlFrag | null => {
  if (requiredInstrumentIds.length === 0 && requiredAuthorIds.length === 0) return null;

  const params: unknown[] = [];
  const ph = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  // Same-chart conditions on the chart alias `c` — every required instrument, plus the primary author.
  const chartParts: string[] = [];
  for (const id of requiredInstrumentIds)
    chartParts.push(
      `EXISTS (SELECT 1 FROM "ChartInstrument" ci WHERE ci.chart_id = c.id AND ci.instrument_id = ${ph(id)})`,
    );
  if (requiredAuthorIds.length)
    chartParts.push(
      `EXISTS (SELECT 1 FROM "ChartAuthor" ca WHERE ca.chart_id = c.id AND ca.position = 0 AND ca.author_id IN (${requiredAuthorIds.map(ph).join(", ")}))`,
    );

  return {
    sql: `EXISTS (SELECT 1 FROM "Chart" c WHERE c.song_id = t0.id AND ${chartParts.join(" AND ")})`,
    params,
  };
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

/** Resolve the browse required params (instrument config keys + author ids) into the song-level
 *  filter fragment, or null when nothing is required (the handler keeps its cached fast path).
 *  Instrument keys are resolved to ids via the shared lookup cache. */
export const resolveRequiredFilter = async (
  source: IProteusSession,
  requiredInstruments: string[],
  requiredAuthors: string[],
): Promise<SqlFrag | null> => {
  if (requiredInstruments.length === 0 && requiredAuthors.length === 0) return null;
  const lk = await loadLookups(source);
  const instrumentIds = requiredInstruments
    .map((key) => lk.instrumentKeyToId.get(key))
    .filter((v): v is string => v != null);
  return buildRequiredSongFilter(instrumentIds, requiredAuthors);
};
