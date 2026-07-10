import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  requiredDifficulties,
} from "./list-params.js";

export const GENRE_SONG_ORDER_FIELDS = [
  "chartCount",
  "popularity",
  "name",
  "year",
] as const;
export type GenreSongOrderField = (typeof GENRE_SONG_ORDER_FIELDS)[number];

/**
 * `GET /v1/genres/:genreId/songs` — songs in the genre. `Song.genreId` is a real
 * column, so this is a direct repository read sortable by any Song column.
 * `genreId` comes from the path param.
 */
export const genreSongsRequestSchema = z.object({
  genreId: z.string().min(1),
  page,
  pageSize,
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
  sort: makeSortSchema(GENRE_SONG_ORDER_FIELDS, [{ field: "chartCount", dir: "desc" }]),
});
export type GenreSongsRequest = z.infer<typeof genreSongsRequestSchema>;
