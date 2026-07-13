import { z } from "zod";
import { chartFlagsSchema } from "./flags.js";
import { chartIssueSchema } from "./issues.js";
import { paginatedSchema, type Paginated } from "./pagination.js";
import { songCardChartSchema } from "./song-card-chart.js";

/** A charted instrument with its difficulty rating (0–6, null = unknown) and the difficulty tiers it
 *  charts (config keys easy/medium/hard/expert, present = noteCount > 0; canonical order in
 *  {@link DIFFICULTY_ORDER}). Powers the card's difficulty badge + the per-instrument require. */
export const chartInstrumentSchema = z.object({
  instrument: z.string(),
  rating: z.number().nullable(),
  difficulties: z.array(z.string()).default([]),
});

/** One downloadable chart. Binaries go direct to enchor's CDN; the proxy builds
 *  `downloadUrl` (already the `_novideo` variant when the chart has a video background).
 *  `chartHash` is the enchor permalink key AND the content-version marker; song-level `artUrl`
 *  carries the art. */
export const songChartSchema = z.object({
  id: z.string(), // our lindorm id (cht_…)
  enchorChartId: z.number(), // stable chart identity (survives re-uploads); for /report
  downloadUrl: z.string(),
  /** The WITH-VIDEO download, for a chart that has a video background — `downloadUrl` above is always
   *  the `_novideo` variant (video backgrounds are 10–30× the size, so stripped is the default).
   *  null when the chart has no video background. The client uses this instead of `downloadUrl` when
   *  the user's `downloadVideos` setting is on; it must never string-strip `_novideo` itself — the
   *  proxy owns media URLs. Downloading the video does NOT affect installed-matching (`contentKey` is
   *  video-invariant; the desktop scanner strips video files before fingerprinting). */
  videoDownloadUrl: z.string().nullable(),
  /** enchor's file-content MD5 (the `<md5>.sng` download identity). The desktop scanner matches an
   *  installed chart's scan-chart md5 against this to flag "installed". Nullable only for pre-md5 rows
   *  (backfilled); new ingests always carry it. */
  md5: z.string().nullable(),
  /** Version- and rename-proof content fingerprint (per-tier note counts + peak NPS, audio length,
   *  instrument set — see `@fretwork/core` `chartFingerprint`). The desktop scanner builds the SAME key
   *  from a local chart, so an installed chart is matched by set membership even when Bridge has renamed
   *  its song.ini (which `md5` can't survive). The proxy always computes it. */
  contentKey: z.string(),
  /** Enchor's content hash — doubles as the chart's VERSION marker: stable while the chart is
   *  unchanged, changes when the charter re-uploads. A client stores it at download time and compares
   *  to the current value (matched on the stable `enchorChartId`) to detect "an update is available".
   *  We keep only the current version, not re-upload history; `modifiedAt` says WHEN it last changed. */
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
});

export type SongChart = z.infer<typeof songChartSchema>;

/** A song's membership in a setlist (song-level), carrying what a compact setlist card needs. `id`
 *  links to `/setlists/:id`; `name` is the (leaf) setlist's display name (e.g. "Rock Band 3 — store",
 *  "Custom Songs Central"); `role` is its role key (`official`/`store`/`track`/…, null for a bare
 *  parent). Cover: `artUrl` when the setlist has box art, else `coverTiles` (up to 4 top-song covers
 *  for a collage). `songCount` for the card subtitle. */
export const songSetlistSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  role: z.string().nullable(),
  artUrl: z.string().nullable(),
  coverTiles: z.array(z.string()),
  songCount: z.number(),
});

/** An external music-service link for a song (Deezer / Apple Music / iTunes Store), from the
 *  enrichment workers. `embedUrl` is the iframe player (null for the iTunes Store link). Only matched
 *  links are returned. Preview clips are NOT here — they come from `GET /v1/songs/:id/preview`. */
export const songLinkSchema = z.object({
  provider: z.string(),
  url: z.string(),
  embedUrl: z.string().nullable(),
});
export type SongLinkDto = z.infer<typeof songLinkSchema>;

/** `GET /v1/songs/:songId/preview` — the lean payload the audio player needs to play + display a
 *  song's 30s preview, resolved server-side (Apple first, then Deezer, then any). 404 when the song
 *  has no preview. Keeps preview urls out of the list/detail responses. */
export const songPreviewResponseSchema = z.object({
  title: z.string(),
  subtitle: z.string().nullable(), // artist credit
  imageUrl: z.string().nullable(), // album art
  url: z.string(), // the preview clip
  provider: z.string(), // which provider it streams from (brands the player)
});
export type SongPreviewResponse = z.infer<typeof songPreviewResponseSchema>;

/** One playable instrument in a chart preview: the config key + the difficulty tiers it charts
 *  (`easy`/`medium`/`hard`/`expert`). Only instruments the chart-preview renderer supports are
 *  returned (vocals has no highway, so it's excluded). */
export const chartPreviewInstrumentSchema = z.object({
  instrument: z.string(),
  difficulties: z.array(z.string()),
});

/** `GET /v1/charts/:chartId/preview` — the lean payload the chart-preview player needs: the `.sng`
 *  URL to render (our `downloadUrl` — the renderer ignores the video track) + song title/art for the
 *  player chrome + the playable instruments. The client picks WHICH instrument/difficulty to render
 *  from the user's settings priority (settings live only on the client). 404 when the chart is
 *  unknown or has no player-supported instrument. */
export const chartPreviewResponseSchema = z.object({
  sngUrl: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(), // artist credit
  imageUrl: z.string().nullable(), // album art
  instruments: z.array(chartPreviewInstrumentSchema),
});
export type ChartPreviewResponse = z.infer<typeof chartPreviewResponseSchema>;

/** The song-level fields shared by a search result and the full song detail — everything but the
 *  nested `charts`, which differ (search carries the narrow card chart, detail the full chart). */
const songBaseShape = {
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
  links: z.array(songLinkSchema),
  /** Whether a 30s preview exists (the clip itself comes from `/v1/songs/:id/preview`). Lets a song
   *  card show a play control without carrying preview urls. */
  hasPreview: z.boolean().default(false),
} as const;

/** One search result: a song with its matching charts nested as the NARROW {@link songCardChartSchema}
 *  — the same lean per-chart shape the browse lists carry (instruments + authors + issue severity
 *  counts), enough for the card's settings-based chart pick + instrument row. The full chart (download
 *  urls, flags, nps, …) stays on `GET /v1/songs/:id` ({@link songDetailSchema}). */
export const searchSongSchema = z.object({
  ...songBaseShape,
  charts: z.array(songCardChartSchema),
});

export type SearchSong = z.infer<typeof searchSongSchema>;

/** `GET /v1/songs/:id` — one song with its FULL charts (download urls, hashes, flags, nps, populated
 *  issue breakdown): the client's download surface. Same song-level fields as a search result, richer
 *  charts. */
export const songDetailSchema = z.object({
  ...songBaseShape,
  charts: z.array(songChartSchema),
});

export type SongDetail = z.infer<typeof songDetailSchema>;

/** `POST /search` response — the proteus paginated envelope over songs (`total`,
 *  `page`, `pageSize`, `totalPages`, `hasMore` count songs; `data` is the page). */
export const searchResponseSchema = paginatedSchema(searchSongSchema);

export type SearchResponse = Paginated<SearchSong>;
