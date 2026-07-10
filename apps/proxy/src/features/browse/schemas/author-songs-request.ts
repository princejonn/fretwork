import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  requiredDifficulties,
} from "./list-params.js";

export const AUTHOR_SONG_ORDER_FIELDS = ["name", "chartCount", "year"] as const;
export type AuthorSongOrderField = (typeof AUTHOR_SONG_ORDER_FIELDS)[number];

/**
 * `GET /v1/authors/:authorId/songs` — the distinct songs this author has charted.
 * `authorId` comes from the path param; ordered by name (default), chartCount, or
 * year.
 */
export const authorSongsRequestSchema = z.object({
  authorId: z.string().min(1),
  page,
  pageSize,
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
  sort: makeSortSchema(AUTHOR_SONG_ORDER_FIELDS, [{ field: "name", dir: "asc" }]),
});
export type AuthorSongsRequest = z.infer<typeof authorSongsRequestSchema>;
