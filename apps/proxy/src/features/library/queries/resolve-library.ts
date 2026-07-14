import type { LibraryChart, LibraryChartMatch } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import type { PoolClient } from "pg";

export interface ResolvedLibrary {
  ownedSongIds: string[];
  ownedChartIds: string[];
  /** Per-input-chart best match, aligned to (same length as) the input `charts`; null when unmatched. */
  resolved: (LibraryChartMatch | null)[];
}

// Name-similarity floor for the trigram fallback. pg_trgm's `%` operator already gates on the GUC
// `pg_trgm.similarity_threshold` (default 0.3, index-assisted); the explicit `similarity() >= X` makes
// the floor independent of the session GUC. Conservative enough that a local chart whose song ISN'T in
// the catalog stays unmatched (verified: the real library's 16 content-misses all clear 0.3).
const NAME_SIMILARITY_THRESHOLD = 0.3;

/**
 * Resolve a desktop scan manifest against the catalog: which songs/charts the local library owns, and
 * a per-chart best match (for the Library page's link-to-song).
 *   1. **Exact** — indexed `content_key` containment (the ~99%): yields chart ids + their song ids.
 *   2. **Trigram fallback** — only for the charts step 1 missed, matched by song name (artist a
 *      tiebreak), one batched `VALUES` + `LATERAL` best-match per entry. Content differs from enchor's
 *      copy, so these resolve to a SONG, not a specific chart (`chartId` null).
 */
export const resolveLibrary = async (
  source: IProteusSession,
  charts: LibraryChart[],
): Promise<ResolvedLibrary> => {
  const ownedSongIds = new Set<string>();
  const ownedChartIds = new Set<string>();
  const resolved: (LibraryChartMatch | null)[] = new Array(charts.length).fill(null);

  const contentKeys = [
    ...new Set(charts.map((c) => c.contentKey).filter((k): k is string => Boolean(k))),
  ];

  const client = await source.client<PoolClient>();
  try {
    // 1) Exact — indexed content_key containment. Keep the first chart per key as the representative
    // match (a key can map to several duplicate charts; they're content-identical).
    const matchByKey = new Map<string, LibraryChartMatch>();
    if (contentKeys.length) {
      const exact = await client.query<{
        id: string;
        song_id: string;
        content_key: string;
        has_lyrics: boolean;
      }>(
        `SELECT id, song_id, content_key, has_lyrics FROM "chart" WHERE content_key = ANY($1::text[])`,
        [contentKeys],
      );
      for (const row of exact.rows) {
        ownedChartIds.add(row.id);
        ownedSongIds.add(row.song_id);
        if (!matchByKey.has(row.content_key))
          matchByKey.set(row.content_key, {
            songId: row.song_id,
            chartId: row.id,
            // enchor's truth. The desktop compares it to the LOCAL file's lyrics to tell its own
            // injected lyrics from a charter's — see `libraryChartMatchSchema.hasLyrics`.
            hasLyrics: row.has_lyrics,
          });
      }
      charts.forEach((c, i) => {
        const match = c.contentKey ? matchByKey.get(c.contentKey) : undefined;
        if (match) resolved[i] = match;
      });
    }

    // 2) Trigram fallback — charts the exact pass missed, with a non-empty name. Track each miss's
    // ORIGINAL index so the per-input result maps back.
    const missIndices: number[] = [];
    charts.forEach((c, i) => {
      if (!resolved[i] && c.name.trim().length > 0) missIndices.push(i);
    });
    if (missIndices.length) {
      const values: string[] = [];
      const params: string[] = [];
      missIndices.forEach((origIdx, j) => {
        // `j` is the local (0-based) row id echoed back; name/artist are params. First row casts to
        // text so pg can infer the VALUES column types.
        const name = `$${j * 2 + 2}${j === 0 ? "::text" : ""}`;
        const artist = `$${j * 2 + 3}${j === 0 ? "::text" : ""}`;
        values.push(`(${j}, ${name}, ${artist})`);
        params.push(charts[origIdx].name, charts[origIdx].artist);
      });
      const res = await client.query<{ idx: number; song_id: string }>(
        `WITH q(idx, name, artist) AS (VALUES ${values.join(",")})
         SELECT q.idx, m.song_id
         FROM q
         CROSS JOIN LATERAL (
           SELECT s.id AS song_id
           FROM "song" s
           WHERE s.name % q.name AND similarity(s.name, q.name) >= $1
           ORDER BY similarity(s.name, q.name) + 0.5 * similarity(s.artist_credit, q.artist) DESC
           LIMIT 1
         ) m`,
        [NAME_SIMILARITY_THRESHOLD, ...params],
      );
      for (const row of res.rows) {
        ownedSongIds.add(row.song_id);
        // Trigram = a song-only match: content differs, so no single chart is identified and we can't
        // speak to its lyrics either.
        resolved[missIndices[row.idx]] = {
          songId: row.song_id,
          chartId: null,
          hasLyrics: null,
        };
      }
    }
  } finally {
    client.release();
  }

  return {
    ownedSongIds: [...ownedSongIds],
    ownedChartIds: [...ownedChartIds],
    resolved,
  };
};
