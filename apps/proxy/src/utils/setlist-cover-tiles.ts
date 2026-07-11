import type { IProteusSession } from "@lindorm/proteus";
import type { PoolClient } from "pg";

/**
 * Up to 4 distinct album covers per setlist — its most-popular songs' art — for the collage tile the
 * client shows when a setlist has no curated box art (community/custom setlists). Box-art (game)
 * setlists resolve to an empty array (their songs live on child setlists, and box art wins anyway).
 *
 * A window query over the setlist's direct songs: dedupe by cover (keeping each cover's most-popular
 * song), then the top 4 by popularity. Keyed by setlist id. Cheap — the setlist list is tiny.
 */
export const fetchCoverTiles = async (
  proteus: IProteusSession,
  setlistIds: string[],
): Promise<Map<string, string[]>> => {
  const tiles = new Map<string, string[]>();
  if (setlistIds.length === 0) return tiles;

  const client = await proteus.client<PoolClient>();
  try {
    const { rows } = await client.query<{ setlist_id: string; tiles: string[] }>(
      `SELECT setlist_id, array_agg(art_url ORDER BY pop DESC) AS tiles
         FROM (
           SELECT setlist_id, art_url, pop,
                  row_number() OVER (PARTITION BY setlist_id ORDER BY pop DESC, art_url) AS rn
             FROM (
               SELECT ss.setlist_id, so.art_url, MAX(so.popularity) AS pop
                 FROM "setlist_song" ss
                 JOIN "song" so ON so.id = ss.song_id
                WHERE ss.setlist_id = ANY($1) AND so.art_url IS NOT NULL
                GROUP BY ss.setlist_id, so.art_url
             ) g
         ) r
        WHERE rn <= 4
        GROUP BY setlist_id`,
      [setlistIds],
    );
    for (const row of rows) tiles.set(row.setlist_id, row.tiles);
    return tiles;
  } finally {
    client.release();
  }
};
