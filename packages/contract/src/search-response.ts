import { z } from "zod";
import { chartFlagsSchema } from "./flags.js";
import { paginatedSchema, type Paginated } from "./pagination.js";

/** A charted instrument with its difficulty rating (0–6, null = unknown). */
export const chartInstrumentSchema = z.object({
  instrument: z.string(),
  rating: z.number().nullable(),
});

/** One downloadable chart. Binaries go direct to enchor's CDN — the client
 *  builds the URLs from `md5` (download), `albumArtMd5` (art), `chartHash`
 *  (permalink); `flags.hasVideoBackground` decides the `_novideo` variant. */
export const songChartSchema = z.object({
  id: z.string(), // our lindorm id (cht_…)
  enchorChartId: z.number(), // for /report
  md5: z.string(),
  chartHash: z.string(),
  albumArtMd5: z.string().nullable(),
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
  modifiedAt: z.iso.datetime(),
  versions: z.array(z.unknown()).default([]), // older re-uploads, latest-first
});

export type SongChart = z.infer<typeof songChartSchema>;

/** A song's membership in a setlist (song-level). */
export const songSetlistSchema = z.object({
  id: z.string(),
  role: z.string(),
});

/** One result: a song with its matching charts nested. */
export const searchSongSchema = z.object({
  songKey: z.string(),
  name: z.string(),
  artist: z.string(),
  album: z.string().nullable(),
  year: z.string().nullable(),
  genre: z.string().nullable(),
  albumArtMd5: z.string().nullable(),
  chartCount: z.number(), // charts matching the active filter (= charts.length)
  totalCharts: z.number(), // all charts of this song
  setlists: z.array(songSetlistSchema),
  charts: z.array(songChartSchema),
});

export type SearchSong = z.infer<typeof searchSongSchema>;

/** `POST /search` response — the proteus paginated envelope over songs (`total`,
 *  `page`, `pageSize`, `totalPages`, `hasMore` count songs; `data` is the page). */
export const searchResponseSchema = paginatedSchema(searchSongSchema);

export type SearchResponse = Paginated<SearchSong>;
