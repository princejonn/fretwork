import { z } from "zod";

/** One locally-installed chart in a resolve manifest — the minimal identity the proxy needs to match it
 *  to the catalog: the content fingerprint (exact match) + the song name/artist (trigram fallback for
 *  the ~1% whose content differs from enchor's copy). No md5: a byte-identical chart yields the same
 *  `contentKey` (md5 ⊆ contentKey), so it's redundant server-side — the client's own inline md5
 *  fast-path still uses the scanner's md5 set. */
export const libraryChartSchema = z.object({
  /** `@fretwork/core` `chartFingerprint`; null when the chart didn't parse (no notesData). */
  contentKey: z.string().nullable().default(null),
  name: z.string(),
  artist: z.string(),
});
export type LibraryChart = z.infer<typeof libraryChartSchema>;

/** `POST /v1/library/resolve` request — the desktop scan manifest. Capped so a pathological library
 *  can't blow up the query. */
export const libraryResolveRequestSchema = z.object({
  charts: z.array(libraryChartSchema).max(20000),
});
export type LibraryResolveRequest = z.infer<typeof libraryResolveRequestSchema>;

/** `POST /v1/library/resolve` response — which catalog songs/charts the manifest owns. `ownedChartIds`
 *  are exact (contentKey/md5) matches; `ownedSongIds` also includes trigram name-matched songs (which
 *  resolve to a song, not a specific chart). The client flags a song owned when its id is in
 *  `ownedSongIds`, and a chart installed when its id is in `ownedChartIds`. */
export const libraryResolveResponseSchema = z.object({
  ownedSongIds: z.array(z.string()),
  ownedChartIds: z.array(z.string()),
});
export type LibraryResolveResponse = z.infer<typeof libraryResolveResponseSchema>;
