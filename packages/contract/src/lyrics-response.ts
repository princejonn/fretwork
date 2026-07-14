import { z } from "zod";

/**
 * `GET /v1/songs/:songId/lyrics` — one song's LRCLIB lyrics, fetched imperatively at download time so
 * the client can write them next to the chart. 404s when the song is unknown or we have no match, so
 * every served row IS a match — which is what makes `lrclibId` non-null here.
 *
 * Tight on purpose: the auditing columns the worker keeps (matchedArtist/matchedTitle/source/status/
 * attempts) are cursor + provenance state, not something the client renders — they stay server-side.
 *
 * A match may carry synced lyrics, plain lyrics, or both — hence both nullable. `instrumental` flags a
 * known-instrumental track: a match with no words, never to be injected.
 *
 * ⚠ The synced timestamps are relative to the COMMERCIAL recording; a chart's audio may be a different
 * master. Any per-chart alignment nudge is the client's, at injection time.
 */
export const songLyricsSchema = z.object({
  /** LRCLIB's record id — re-fetch a fresh copy via their `/api/get/:id`. */
  lrclibId: z.number(),
  /** LRC with `[mm:ss.xx]` timestamps — the thing that makes lyrics scroll in-game. */
  syncedLyrics: z.string().nullable(),
  /** Unsynced fallback: a match may have plain lyrics but no synced ones. */
  plainLyrics: z.string().nullable(),
  instrumental: z.boolean(),
  /** Track length (seconds) LRCLIB matched on — lets the client sanity-check it against the chart. */
  duration: z.number().nullable(),
});
export type SongLyricsResponse = z.infer<typeof songLyricsSchema>;
