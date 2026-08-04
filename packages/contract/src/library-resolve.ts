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
  /** Does the chart have lyrics **as published** (enchor's truth)? Null when no single chart matched.
   *
   *  This is how the desktop tells ITS OWN injected lyrics from a charter's: the catalog says the chart
   *  ships without lyrics, but the local copy has them ⇒ we wrote them. Exact, retroactive, and needs no
   *  client bookkeeping — which matters because after injection a chart is otherwise indistinguishable
   *  from one that always had lyrics, so neither "re-apply with a new offset" nor "remove" could find
   *  them again. */
  hasLyrics: z.boolean().nullable(),
  /** Catalog authors of the matched chart — `id` matches `settings.authorPriority[].id` for the
   *  client's preferred-author library filter. Empty for a trigram (song-only) match with no single
   *  chart. Primary author first (credit order). */
  authors: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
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

/** `POST /v1/library/lyrics` request — the owned song ids (from resolve) whose lyrics the desktop wants
 *  to inject into charts it has ALREADY installed (Bridge's `ilsGetChartsMissing`). Capped at 200 ids,
 *  the same ceiling as {@link songChartsRequestSchema}; the client chunks larger libraries. */
export const libraryLyricsRequestSchema = z.object({
  songIds: z.array(z.string().min(1)).min(1).max(200),
});
export type LibraryLyricsRequest = z.infer<typeof libraryLyricsRequestSchema>;

/** One injectable song's lyrics. Only the LRC is served: injection needs the timestamps, so a plain-only
 *  match is useless here (unlike `GET /v1/songs/:songId/lyrics`, which serves the whole match for the
 *  single-song download path) — hence `syncedLyrics` is non-null, not nullable. */
export const libraryLyricSchema = z.object({
  songId: z.string(),
  /** LRC with `[mm:ss.xx]` timestamps. */
  syncedLyrics: z.string(),
});
export type LibraryLyric = z.infer<typeof libraryLyricSchema>;

/** `POST /v1/library/lyrics` response — ONLY the songs we can actually inject: a matched LRCLIB row with
 *  synced lyrics that isn't instrumental. A song with no usable lyrics is simply ABSENT (no nulls, no
 *  error — same "unknown ids are simply absent" convention as {@link songDownloadSchema}), so the client
 *  reads `response.length` as "we have lyrics for N of the N you asked about". */
export const libraryLyricsResponseSchema = z.array(libraryLyricSchema);
export type LibraryLyricsResponse = z.infer<typeof libraryLyricsResponseSchema>;

/** `POST /v1/library/lyrics/available` request — same body as {@link libraryLyricsRequestSchema}. */
export const libraryLyricsAvailableRequestSchema = libraryLyricsRequestSchema;
export type LibraryLyricsAvailableRequest = z.infer<
  typeof libraryLyricsAvailableRequestSchema
>;

/** `POST /v1/library/lyrics/available` response — just the song ids we could actually inject lyrics for.
 *
 * The IDS-ONLY twin of {@link libraryLyricsResponseSchema}, and it exists so the UI can be HONEST: the
 * Library's "Add lyrics (N)" action must show the number of charts we can REALLY fix and disappear at
 * zero — never offer something we can't deliver. Asking that question with the full endpoint would haul
 * every LRC blob (multi-KB each, hundreds of songs) on every page load, just to count them. */
export const libraryLyricsAvailableResponseSchema = z.array(z.string());
export type LibraryLyricsAvailableResponse = z.infer<
  typeof libraryLyricsAvailableResponseSchema
>;
