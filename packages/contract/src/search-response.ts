import { z } from "zod";
import { chartFlagsSchema } from "./flags.js";
import { chartIssueSchema } from "./issues.js";
import { paginatedSchema, type Paginated } from "./pagination.js";

/** A charted instrument with its difficulty rating (0–6, null = unknown). */
export const chartInstrumentSchema = z.object({
  instrument: z.string(),
  rating: z.number().nullable(),
});

/** One downloadable chart. Binaries go direct to enchor's CDN; the proxy builds
 *  `downloadUrl` (already the `_novideo` variant when the chart has a video background).
 *  `chartHash` is the enchor permalink key; song-level `artUrl` carries the art. */
export const songChartSchema = z.object({
  id: z.string(), // our lindorm id (cht_…)
  enchorChartId: z.number(), // for /report
  downloadUrl: z.string(),
  chartHash: z.string(),
  icon: z.string().nullable(),
  authors: z.array(z.string()),
  /** True when any author is an official studio (Harmonix/Neversoft/…) — a disc chart. */
  official: z.boolean(),
  instruments: z.array(chartInstrumentSchema),
  source: z.string().nullable(), // pack/source name (enchor packName); null if loose
  variant: z.string(),
  drumType: z.string().nullable(),
  drumsReviewed: z.boolean(),
  lengthSec: z.number().nullable(),
  yearNum: z.number().nullable(),
  avgNps: z.number().nullable(),
  maxNps: z.number().nullable(),
  flags: chartFlagsSchema,
  /** Total chart problems (sum across codes). Always present (cheap badge/sort/clean filter). */
  issueCount: z.number().int(),
  /** Aggregated problem breakdown (one entry per code). Populated on song detail; `[]` in search
   *  results to keep the page tight — filter/sort on `issueCount` there instead. */
  issues: z.array(chartIssueSchema).default([]),
  modifiedAt: z.iso.datetime(),
  versions: z.array(z.unknown()).default([]), // older re-uploads, latest-first
});

export type SongChart = z.infer<typeof songChartSchema>;

/** A song's membership in a setlist (song-level). */
export const songSetlistSchema = z.object({
  id: z.string(),
  role: z.string(),
});

/** An external music-service link for a song (Deezer / Apple Music / iTunes Store), from the
 *  enrichment workers. `embedUrl` is the iframe player (null for the iTunes Store link); `previewUrl`
 *  is a 30s clip when the provider offers a stable one. Only matched links are returned. */
export const songLinkSchema = z.object({
  provider: z.string(),
  url: z.string(),
  embedUrl: z.string().nullable(),
  previewUrl: z.string().nullable(),
});
export type SongLinkDto = z.infer<typeof songLinkSchema>;

/** One result: a song with its matching charts nested. */
export const searchSongSchema = z.object({
  id: z.string(), // the song's lindorm id (sng_…) — the stable key for linking (URLs use this)
  songKey: z.string(),
  name: z.string(),
  artist: z.string(),
  // Ids alongside the display names so the client can link a song to its artist / album / genre
  // browse pages. album/genre are nullable (a song may have neither).
  artistId: z.string(),
  artistImageUrl: z.string().nullable(), // artist avatar (circle) on the detail page
  album: z.string().nullable(),
  albumId: z.string().nullable(),
  year: z.string().nullable(),
  genre: z.string().nullable(),
  genreId: z.string().nullable(),
  artUrl: z.string().nullable(),
  chartCount: z.number(), // charts matching the active filter (= charts.length)
  totalCharts: z.number(), // all charts of this song
  setlists: z.array(songSetlistSchema),
  charts: z.array(songChartSchema),
  links: z.array(songLinkSchema),
});

export type SearchSong = z.infer<typeof searchSongSchema>;

/** `POST /search` response — the proteus paginated envelope over songs (`total`,
 *  `page`, `pageSize`, `totalPages`, `hasMore` count songs; `data` is the page). */
export const searchResponseSchema = paginatedSchema(searchSongSchema);

export type SearchResponse = Paginated<SearchSong>;
