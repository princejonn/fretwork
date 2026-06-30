import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";

// Each statement recomputes one denormalized count: target.column ← COUNT of the
// source rows grouped by the FK that points back to the target. Rows with no
// related source keep their @Default(0) (only Artist.album_count is ever 0, since
// every other dimension row is created from a row that references it).
const REFRESH_STATEMENTS: readonly string[] = [
  `UPDATE "Artist" t SET song_count = c.n
     FROM (SELECT artist_id, COUNT(*) n FROM "Song" GROUP BY artist_id) c
     WHERE c.artist_id = t.id`,
  `UPDATE "Artist" t SET album_count = c.n
     FROM (SELECT artist_id, COUNT(*) n FROM "Album" GROUP BY artist_id) c
     WHERE c.artist_id = t.id`,
  `UPDATE "Album" t SET song_count = c.n
     FROM (SELECT album_id, COUNT(*) n FROM "Song" WHERE album_id IS NOT NULL GROUP BY album_id) c
     WHERE c.album_id = t.id`,
  `UPDATE "Genre" t SET song_count = c.n
     FROM (SELECT genre_id, COUNT(*) n FROM "Song" WHERE genre_id IS NOT NULL GROUP BY genre_id) c
     WHERE c.genre_id = t.id`,
  `UPDATE "Genre" t SET chart_count = c.n
     FROM (SELECT genre_id, COUNT(*) n FROM "Chart" WHERE genre_id IS NOT NULL GROUP BY genre_id) c
     WHERE c.genre_id = t.id`,
  `UPDATE "Song" t SET chart_count = c.n
     FROM (SELECT song_id, COUNT(*) n FROM "Chart" GROUP BY song_id) c
     WHERE c.song_id = t.id`,
  `UPDATE "Charter" t SET chart_count = c.n
     FROM (SELECT charter_id, COUNT(*) n FROM "ChartCharter" GROUP BY charter_id) c
     WHERE c.charter_id = t.id`,
];

/**
 * Recompute the denormalized dimension counts after a full load. The catalog is
 * read-only between loads (we only ingest from the upstream source), so these
 * stored counts stay accurate and are directly sortable in queries — unlike a
 * @RelationCount, which is recomputed per read and cannot be ordered by.
 */
export const refreshCounts = async (source: IProteusSource): Promise<void> => {
  const client = await source.client<PoolClient>();
  try {
    for (const statement of REFRESH_STATEMENTS) {
      await client.query(statement);
    }
  } finally {
    client.release();
  }
};
