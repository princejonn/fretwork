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

/** One manifest chart's best catalog match. `chartId` is the specific catalog chart for an exact
 *  content match; null for a trigram (song-only) match, where content differs so no single chart is
 *  identified. */
export const libraryChartMatchSchema = z.object({
  songId: z.string(),
  chartId: z.string().nullable(),
});
export type LibraryChartMatch = z.infer<typeof libraryChartMatchSchema>;

/** `POST /v1/library/resolve` response. `ownedChartIds` = exact content matches; `ownedSongIds` also
 *  includes trigram name-matched songs — the client flags a song owned / chart installed by id
 *  membership. `resolved` is the per-input-chart best match, **same order + length as the request
 *  `charts`** (null = unmatched) — the desktop Library page uses it to link each local chart to its
 *  catalog song. */
export const libraryResolveResponseSchema = z.object({
  ownedSongIds: z.array(z.string()),
  ownedChartIds: z.array(z.string()),
  resolved: z.array(libraryChartMatchSchema.nullable()),
});
export type LibraryResolveResponse = z.infer<typeof libraryResolveResponseSchema>;

/** `POST /v1/library/songs` request — the owned song ids (from resolve) to hydrate as a browse-shaped
 *  page for the desktop Library song grid. Paginated server-side (name asc), so the DOM only holds one
 *  page. Response is the shared `SongsResponse` (`Paginated<BrowseSong>`). */
export const librarySongsRequestSchema = z.object({
  songIds: z.array(z.string()).max(20000),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(250).default(100),
});
export type LibrarySongsRequest = z.infer<typeof librarySongsRequestSchema>;
