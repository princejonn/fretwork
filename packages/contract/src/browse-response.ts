import { z } from "zod";
import { paginatedSchema, type Paginated } from "./pagination.js";
import { songCardChartSchema } from "./song-card-chart.js";

// Browse responses — the proteus paginated envelope over lightweight dimension
// DTOs (no lindorm version/timestamps). Counts are the denormalized, sortable
// columns refreshed each load.

/** One artist in the browse list. */
export const browseArtistSchema = z.object({
  id: z.string(),
  name: z.string(),
  artUrl: z.string().nullable(),
  imageUrl: z.string().nullable(),
  songCount: z.number(),
  albumCount: z.number(),
});
export type BrowseArtist = z.infer<typeof browseArtistSchema>;
export const artistsResponseSchema = paginatedSchema(browseArtistSchema);
export type ArtistsResponse = Paginated<BrowseArtist>;

/** One album in the browse list (scoped to its artist; year/art may be null). */
export const browseAlbumSchema = z.object({
  id: z.string(),
  name: z.string(),
  artist: z.string(), // the album's artist name (for cards + the album breadcrumb link)
  artistId: z.string(),
  year: z.string().nullable(),
  artUrl: z.string().nullable(),
  songCount: z.number(),
});
export type BrowseAlbum = z.infer<typeof browseAlbumSchema>;
export const albumsResponseSchema = paginatedSchema(browseAlbumSchema);
export type AlbumsResponse = Paginated<BrowseAlbum>;

/** One genre in the browse list. */
export const browseGenreSchema = z.object({
  id: z.string(),
  name: z.string(),
  artUrl: z.string().nullable(),
  songCount: z.number(),
  chartCount: z.number(),
});
export type BrowseGenre = z.infer<typeof browseGenreSchema>;
export const genresResponseSchema = paginatedSchema(browseGenreSchema);
export type GenresResponse = Paginated<BrowseGenre>;

/** One author (charter) in the browse list. `isOfficial` = Harmonix/Neversoft. */
export const browseAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  chartCount: z.number(),
  isOfficial: z.boolean(),
});
export type BrowseAuthor = z.infer<typeof browseAuthorSchema>;
export const authorsResponseSchema = paginatedSchema(browseAuthorSchema);
export type AuthorsResponse = Paginated<BrowseAuthor>;

/** The complete author list (unpaginated) for the settings author-priority picker — a small,
 *  bounded set, served flat + cached server-side so the client filters/sorts it locally. */
export const allAuthorsResponseSchema = z.array(browseAuthorSchema);
export type AllAuthorsResponse = BrowseAuthor[];

/** One song in a browse list (e.g. a genre's songs) — lightweight, no charts.
 *  The client fetches a song's charts separately when it needs them. */
export const browseSongSchema = z.object({
  id: z.string(), // the song's lindorm id — the stable key for linking (URLs use this)
  songKey: z.string(),
  name: z.string(),
  artist: z.string(),
  album: z.string().nullable(),
  year: z.string().nullable(),
  artUrl: z.string().nullable(),
  chartCount: z.number(),
  /** Whether a 30s preview exists (clip served by `/v1/songs/:id/preview`) — the card's play control. */
  hasPreview: z.boolean().default(false),
  /** Narrow per-chart data so the card can resolve its instrument row (see {@link songCardChartSchema}). */
  charts: z.array(songCardChartSchema).default([]),
});
export type BrowseSong = z.infer<typeof browseSongSchema>;
export const songsResponseSchema = paginatedSchema(browseSongSchema);
export type SongsResponse = Paginated<BrowseSong>;
