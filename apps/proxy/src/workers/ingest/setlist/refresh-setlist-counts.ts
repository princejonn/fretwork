import type { PoolClient } from "pg";

/**
 * Refresh the denormalized Setlist.songCount/childCount across all setlists from
 * the current SetlistSong rows: a child/leaf gets its direct membership count; a
 * parent gets the sum across its children plus a child count. Idempotent — run
 * after the memberships are inserted. Backs the /v1/setlists browse.
 */
export const refreshSetlistCounts = async (client: PoolClient): Promise<void> => {
  await client.query(
    `UPDATE "setlist" s SET song_count = COALESCE(sub.c, 0)
       FROM (SELECT setlist_id, count(*) c FROM "setlist_song" GROUP BY setlist_id) sub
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
