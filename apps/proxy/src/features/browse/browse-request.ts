import { z } from "zod";

// Request schemas for the browse endpoints. These are proxy-internal input
// validation (server-side only), so they live with their handlers rather than in
// the shared contract package — only the *responses* are shared with the client.
// camelCase: pylon merges + camelCases body/query/path into ctx.data before
// useSchema validates against these.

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

/** Single artist by id — the :artistId path param, validated on ctx.data. */
export const artistRequestSchema = z.object({
  artistId: z.string().min(1),
});
export type ArtistRequest = z.infer<typeof artistRequestSchema>;

export const ALBUM_ORDER_FIELDS = ["songCount", "year", "name"] as const;
export type AlbumOrderField = (typeof ALBUM_ORDER_FIELDS)[number];

// Album list query — one shape for the global list and for an artist's albums.
// `artistId` is supplied by the /v1/artists/:artistId/albums path param, which
// pylon merges into ctx.data and validates here; absent for the global list.
export const albumsRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(ALBUM_ORDER_FIELDS).default("songCount"),
  artistId: z.string().min(1).optional(),
});
export type AlbumsRequest = z.infer<typeof albumsRequestSchema>;

/** Single album by id — the :albumId path param, validated on ctx.data. */
export const albumRequestSchema = z.object({
  albumId: z.string().min(1),
});
export type AlbumRequest = z.infer<typeof albumRequestSchema>;

export const GENRE_ORDER_FIELDS = ["songCount", "chartCount", "name"] as const;
export type GenreOrderField = (typeof GENRE_ORDER_FIELDS)[number];

export const genresRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(GENRE_ORDER_FIELDS).default("songCount"),
});
export type GenresRequest = z.infer<typeof genresRequestSchema>;

/** Single genre by id — the :genreId path param, validated on ctx.data. */
export const genreRequestSchema = z.object({
  genreId: z.string().min(1),
});
export type GenreRequest = z.infer<typeof genreRequestSchema>;
