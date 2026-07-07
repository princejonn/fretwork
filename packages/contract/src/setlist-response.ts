import { z } from "zod";
import { paginatedSchema, type Paginated } from "./pagination.js";
import { songCardChartSchema } from "./song-card-chart.js";

// Setlist browse — the two-level catalog of games/collections (parents) and
// their role sub-lists (children). The list returns top-level entries; the
// detail returns one setlist plus its children, giving the client the ids +
// roles it passes to the search `setlists` filter. Counts are denormalized,
// refreshed each setlist build.

/** A child sub-list of a setlist (e.g. "Rock Band 3 — official"). */
export const setlistChildSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  role: z.string().nullable(),
  songCount: z.number(),
});
export type SetlistChild = z.infer<typeof setlistChildSchema>;

/** One top-level setlist (a game/collection parent or a standalone community leaf). */
export const browseSetlistSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  category: z.string(),
  // Franchise section for the browse page (guitarHero/rockBand/other/community; null when none,
  // e.g. festival). Client renders section headers from it, in the order the API returns them.
  series: z.string().nullable(),
  role: z.string().nullable(),
  /** Curated cover art (game setlists only; null otherwise). */
  artUrl: z.string().nullable(),
  /** Up to 4 distinct album covers from the setlist's most-popular songs — a Spotify-style collage
   *  tile for setlists with no curated box art. Empty when `artUrl` is set (box art wins). */
  coverTiles: z.array(z.string()),
  songCount: z.number(),
  childCount: z.number(),
});
export type BrowseSetlist = z.infer<typeof browseSetlistSchema>;
export const setlistsResponseSchema = paginatedSchema(browseSetlistSchema);
export type SetlistsResponse = Paginated<BrowseSetlist>;

/** A single setlist with its children (empty for children/leaves). */
export const setlistDetailSchema = browseSetlistSchema.extend({
  children: z.array(setlistChildSchema),
});
export type SetlistDetail = z.infer<typeof setlistDetailSchema>;

/**
 * One song in a setlist's tracklist. The curated `name`/`artist` always render;
 * `matched` is false for songs the wiki lists but our catalog lacks (no chart) —
 * those carry no songKey/art. `role` is the sub-list it belongs to (official/
 * store/…), so a parent's union can be grouped client-side.
 */
export const setlistSongSchema = z.object({
  name: z.string(),
  artist: z.string(),
  matched: z.boolean(),
  songId: z.string().nullable(),
  songKey: z.string().nullable(),
  album: z.string().nullable(),
  year: z.string().nullable(),
  artUrl: z.string().nullable(),
  chartCount: z.number(),
  role: z.string().nullable(),
  /** Whether a 30s preview exists (clip served by `/v1/songs/:id/preview`). `false` when unmatched. */
  hasPreview: z.boolean().default(false),
  /** Narrow per-chart data for the card's instrument row (empty when unmatched — no catalog song). */
  charts: z.array(songCardChartSchema).default([]),
});
export type SetlistSongItem = z.infer<typeof setlistSongSchema>;
export const setlistSongsResponseSchema = paginatedSchema(setlistSongSchema);
export type SetlistSongsResponse = Paginated<SetlistSongItem>;
