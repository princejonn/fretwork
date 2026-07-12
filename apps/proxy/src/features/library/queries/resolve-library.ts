import type { LibraryChart } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import type { PoolClient } from "pg";

export interface ResolvedLibrary {
  ownedSongIds: string[];
  ownedChartIds: string[];
}

// Name-similarity floor for the trigram fallback. pg_trgm's `%` operator already gates on the GUC
// `pg_trgm.similarity_threshold` (default 0.3, index-assisted); the explicit `similarity() >= X` makes
// the floor independent of the session GUC. Conservative enough that a local chart whose song ISN'T in
// the catalog stays unmatched (verified: the real library's 16 content-misses all clear 0.3).
const NAME_SIMILARITY_THRESHOLD = 0.3;

/**
 * Resolve a desktop scan manifest against the catalog: which songs/charts the local library owns.
 *   1. **Exact** — indexed `content_key` containment (the ~99%): yields chart ids + their song ids.
 *   2. **Trigram fallback** — only for the charts step 1 missed, matched by song name (artist a
 *      tiebreak), one batched `VALUES` + `LATERAL` best-match per entry. Content differs from enchor's
 *      copy, so these resolve to a SONG, not a specific chart (song-level "owned", no chart-row badge).
 */
export const resolveLibrary = async (
  source: IProteusSession,
  charts: LibraryChart[],
): Promise<ResolvedLibrary> => {
  const ownedSongIds = new Set<string>();
  const ownedChartIds = new Set<string>();

  const contentKeys = [
    ...new Set(charts.map((c) => c.contentKey).filter((k): k is string => Boolean(k))),
  ];

  const client = await source.client<PoolClient>();
  try {
    // 1) Exact — indexed content_key containment.
    const matchedKeys = new Set<string>();
    if (contentKeys.length) {
      const exact = await client.query<{
        id: string;
        song_id: string;
        content_key: string;
      }>(
        `SELECT id, song_id, content_key FROM "chart" WHERE content_key = ANY($1::text[])`,
        [contentKeys],
      );
      for (const row of exact.rows) {
        ownedChartIds.add(row.id);
        ownedSongIds.add(row.song_id);
        matchedKeys.add(row.content_key);
      }
    }

    // 2) Trigram fallback — only charts the exact pass missed, with a non-empty name.
    const misses = charts.filter(
      (c) => !(c.contentKey && matchedKeys.has(c.contentKey)) && c.name.trim().length > 0,
    );
    if (misses.length) {
      const values: string[] = [];
      const params: string[] = [];
      misses.forEach((c, i) => {
        // First row casts to text so pg can infer the VALUES column types from the params.
        values.push(i === 0 ? `($2::text, $3::text)` : `($${i * 2 + 2}, $${i * 2 + 3})`);
        params.push(c.name, c.artist);
      });
      const res = await client.query<{ song_id: string }>(
        `WITH q(name, artist) AS (VALUES ${values.join(",")})
         SELECT DISTINCT m.song_id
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
      for (const row of res.rows) ownedSongIds.add(row.song_id);
    }
  } finally {
    client.release();
  }

  return { ownedSongIds: [...ownedSongIds], ownedChartIds: [...ownedChartIds] };
};
