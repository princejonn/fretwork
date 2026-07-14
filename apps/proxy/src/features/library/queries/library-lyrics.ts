import type { LibraryLyricsResponse } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { SongLyrics } from "../../../proteus/postgres/entities/index.js";

/**
 * The INJECTABLE lyrics for a batch of songs — the desktop's already-installed library.
 *
 * Every condition is part of "can we inject this?", so all four live in the criteria (the DB filters;
 * we never haul an LRC blob across just to drop it):
 *   - `status: "matched"` — the worker also writes `no_match`/`error` rows as its cursor ("already
 *     tried"), so a row existing does NOT mean we have lyrics.
 *   - `syncedLyrics: { $neq: null }` (compiles to `IS NOT NULL`) — injection needs the timestamps, so a
 *     plain-only match is useless here.
 *   - `instrumental: false` — a real match, just wordless. Nothing to write.
 *
 * Songs with no usable lyrics (and unknown ids) are simply ABSENT from the result — no nulls, no error
 * — so the client reads `length` as "we have lyrics for N of them".
 */
export const libraryLyrics = async (
  source: IProteusSession,
  songIds: string[],
): Promise<LibraryLyricsResponse> => {
  const rows = await source.repository(SongLyrics).find({
    songId: { $in: songIds },
    status: "matched",
    syncedLyrics: { $neq: null },
    instrumental: false,
  });

  // The column is `string | null` in the entity, so re-test it here rather than assert: TS narrows,
  // and a row that somehow slipped the WHERE can never reach the client as a null LRC.
  return rows.flatMap((row) =>
    row.syncedLyrics === null
      ? []
      : [{ songId: row.songId, syncedLyrics: row.syncedLyrics }],
  );
};
