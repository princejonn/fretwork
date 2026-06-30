import { songKey } from "@fretwork/core";
import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";

export type MatchResult = { total: number; matched: number };

/**
 * Resolve each SetlistSong to a catalog Song by folding its curated artist+name
 * into a songKey and matching Song.song_key. Unresolved stays null ("missing": in
 * the setlist but no chart exists). Idempotent — re-running after new songs load
 * picks up newly-available matches. One bulk UPDATE via unnest (null clears a
 * stale match). The fold is JS (songKey), so it can't be a pure-SQL join.
 */
export const matchSetlistSongs = async (source: IProteusSource): Promise<MatchResult> => {
  const client = await source.client<PoolClient>();
  try {
    const songs = await client.query<{ id: string; song_key: string }>(
      'SELECT id, song_key FROM "Song"',
    );
    const idByKey = new Map(songs.rows.map((s) => [s.song_key, s.id]));

    const setlistSongs = await client.query<{
      id: string;
      artist: string;
      name: string;
    }>('SELECT id, artist, name FROM "SetlistSong"');

    const ids: string[] = [];
    const songIds: Array<string | null> = [];
    let matched = 0;
    for (const row of setlistSongs.rows) {
      const songId = idByKey.get(songKey(row.artist, row.name)) ?? null;
      ids.push(row.id);
      songIds.push(songId);
      if (songId) matched += 1;
    }

    if (ids.length) {
      await client.query(
        `UPDATE "SetlistSong" AS ss SET song_id = u.song_id
           FROM unnest($1::text[], $2::text[]) AS u(id, song_id)
           WHERE ss.id = u.id`,
        [ids, songIds],
      );
    }

    return { total: setlistSongs.rows.length, matched };
  } finally {
    client.release();
  }
};
