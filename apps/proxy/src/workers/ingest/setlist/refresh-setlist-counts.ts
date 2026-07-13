import type { PoolClient } from "pg";

/**
 * Refresh the denormalized Setlist.songCount/childCount across all setlists from
 * the current SetlistSong rows: a child/leaf gets its direct membership count; a
 * parent gets the sum across its children plus a child count. Idempotent — run
 * after the memberships are inserted. Backs the /v1/setlists browse.
 *
 * Only rows that RESOLVED to a catalog song count (`count(song_id)` skips NULLs).
 * Uncharted curated entries are kept in the table but hidden by the tracklist API
 * (`setlist-songs-handler`), so counting them would make a setlist claim 117 songs
 * and show 115. The parent rollup sums the children, so it follows automatically.
 */
export const refreshSetlistCounts = async (client: PoolClient): Promise<void> => {
  await client.query(
    `UPDATE "setlist" s SET song_count = COALESCE(sub.c, 0)
       FROM (SELECT setlist_id, count(song_id) c FROM "setlist_song" GROUP BY setlist_id) sub
      WHERE s.id = sub.setlist_id`,
  );
  await client.query(
    `UPDATE "setlist" p
        SET song_count = COALESCE(sub.c, 0), child_count = COALESCE(sub.n, 0)
       FROM (SELECT parent_id, sum(song_count) c, count(*) n
               FROM "setlist" WHERE parent_id IS NOT NULL GROUP BY parent_id) sub
      WHERE p.id = sub.parent_id`,
  );
};
