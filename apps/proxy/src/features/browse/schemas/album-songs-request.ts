import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  requiredDifficulties,
} from "./list-params.js";

export const ALBUM_SONG_ORDER_FIELDS = [
  "name",
  "year",
  "chartCount",
  "popularity",
] as const;
export type AlbumSongOrderField = (typeof ALBUM_SONG_ORDER_FIELDS)[number];

/**
 * `GET /v1/albums/:albumId/songs` — the songs on an album. `Song.albumId` is a real column, so this
 * is a direct paginated read. Defaults to name ascending (no track numbers in the catalog).
 * `albumId` comes from the path param.
 */
export const albumSongsRequestSchema = z.object({
  albumId: z.string().min(1),
  page,
  pageSize,
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
  sort: makeSortSchema(ALBUM_SONG_ORDER_FIELDS, [{ field: "name", dir: "asc" }]),
});
export type AlbumSongsRequest = z.infer<typeof albumSongsRequestSchema>;
