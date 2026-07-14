import type { LibraryLyricsAvailableResponse } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { SongLyrics } from "../../../proteus/postgres/entities/index.js";

/**
 * Which of these songs could we ACTUALLY inject lyrics into? Ids only — no LRC.
 *
 * The ids-only twin of {@link libraryLyrics}, with the identical "can we inject this?" WHERE, so the two
 * can never disagree (a song listed here is one the full endpoint will serve). It exists so the Library's
 * "Add lyrics (N)" action can be honest: N is the number of charts we can really fix, and the button
 * disappears at zero rather than offering something we can't deliver. Answering that with the full
 * endpoint would drag every LRC blob (multi-KB each) across on every page load, just to count them.
 */
export const libraryLyricsAvailable = async (
  source: IProteusSession,
  songIds: string[],
): Promise<LibraryLyricsAvailableResponse> => {
  const rows = await source.repository(SongLyrics).find({
    songId: { $in: songIds },
    status: "matched",
    syncedLyrics: { $neq: null },
    instrumental: false,
  });

  return rows.map((row) => row.songId);
};
