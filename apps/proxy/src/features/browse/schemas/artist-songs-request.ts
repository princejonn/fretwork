import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  requiredDifficulties,
} from "./list-params.js";

export const ARTIST_SONG_ORDER_FIELDS = [
  "name",
  "year",
  "chartCount",
  "popularity",
] as const;
export type ArtistSongOrderField = (typeof ARTIST_SONG_ORDER_FIELDS)[number];

/**
 * `GET /v1/artists/:artistId/songs` — the songs by an artist. `Song.artistId` is a real column, so
 * this is a direct paginated read. Defaults to name ascending. An artist's songs span many albums, so
 * album names are resolved per-row (unlike album-songs, where every row shares one album).
 * `artistId` comes from the path param.
 */
export const artistSongsRequestSchema = z.object({
  artistId: z.string().min(1),
  page,
  pageSize,
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
  sort: makeSortSchema(ARTIST_SONG_ORDER_FIELDS, [{ field: "name", dir: "asc" }]),
});
export type ArtistSongsRequest = z.infer<typeof artistSongsRequestSchema>;
