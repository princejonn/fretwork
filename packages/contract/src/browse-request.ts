import { z } from "zod";

// Browse requests for the dimension lists (artists / albums / genres). Small,
// paginated, sortable by a denormalized count (default) or name. camelCase —
// pylon transforms the snake_case wire on the way in.

const page = z.number().int().min(1).default(1);
const pageSize = z.number().int().min(1).max(250).default(50);
const dir = z.enum(["asc", "desc"]).default("desc");

export const ARTIST_ORDER_FIELDS = ["songCount", "albumCount", "name"] as const;
export type ArtistOrderField = (typeof ARTIST_ORDER_FIELDS)[number];

export const artistsRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(ARTIST_ORDER_FIELDS).default("songCount"),
});
export type ArtistsRequest = z.infer<typeof artistsRequestSchema>;

export const ALBUM_ORDER_FIELDS = ["songCount", "year", "name"] as const;
export type AlbumOrderField = (typeof ALBUM_ORDER_FIELDS)[number];

export const albumsRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(ALBUM_ORDER_FIELDS).default("songCount"),
  /** Narrow to one artist's albums (omit for the global album list). */
  artistId: z.string().min(1).optional(),
});
export type AlbumsRequest = z.infer<typeof albumsRequestSchema>;

export const GENRE_ORDER_FIELDS = ["songCount", "chartCount", "name"] as const;
export type GenreOrderField = (typeof GENRE_ORDER_FIELDS)[number];

export const genresRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(GENRE_ORDER_FIELDS).default("songCount"),
});
export type GenresRequest = z.infer<typeof genresRequestSchema>;
