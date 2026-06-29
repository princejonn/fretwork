import { z } from "zod";
import { paginatedSchema, type Paginated } from "./pagination.js";

// Browse responses — the proteus paginated envelope over lightweight dimension
// DTOs (no lindorm version/timestamps). Counts are the denormalized, sortable
// columns refreshed each load.

/** One artist in the browse list. */
export const browseArtistSchema = z.object({
  id: z.string(),
  name: z.string(),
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
  artistId: z.string(),
  year: z.string().nullable(),
  albumArtMd5: z.string().nullable(),
  songCount: z.number(),
});
export type BrowseAlbum = z.infer<typeof browseAlbumSchema>;
export const albumsResponseSchema = paginatedSchema(browseAlbumSchema);
export type AlbumsResponse = Paginated<BrowseAlbum>;

/** One genre in the browse list. */
export const browseGenreSchema = z.object({
  id: z.string(),
  name: z.string(),
  songCount: z.number(),
  chartCount: z.number(),
});
export type BrowseGenre = z.infer<typeof browseGenreSchema>;
export const genresResponseSchema = paginatedSchema(browseGenreSchema);
export type GenresResponse = Paginated<BrowseGenre>;
