import type { SongLyricsResponse } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { SongLyrics } from "../../../proteus/postgres/entities/index.js";

/**
 * One song's lyrics — null when we have no MATCHED row for it.
 *
 * The lyrics worker also writes `no_match`/`error` rows (they are its cursor: "already tried this
 * song"), so a row existing does NOT mean we have lyrics. Only `status === "matched"` carries them,
 * hence the status is part of the lookup rather than a post-filter.
 *
 * A matched row always carries LRCLIB's record id — but the column is nullable (a miss has none), so
 * an id-less "matched" row would be a worker bug. Treat it as no lyrics rather than serving a row that
 * contradicts the contract's non-null `lrclibId`.
 */
export const songLyricsById = async (
  source: IProteusSession,
  songId: string,
): Promise<SongLyricsResponse | null> => {
  const lyrics = await source
    .repository(SongLyrics)
    .findOne({ songId, status: "matched" });
  if (!lyrics || lyrics.lrclibId === null) return null;

  return {
    lrclibId: lyrics.lrclibId,
    syncedLyrics: lyrics.syncedLyrics,
    plainLyrics: lyrics.plainLyrics,
    instrumental: lyrics.instrumental,
    duration: lyrics.duration,
  };
};
