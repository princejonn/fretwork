import { z } from "zod";
import { dir, page, pageSize, search } from "./list-params.js";

export const GENRE_ORDER_FIELDS = [
  "songCount",
  "chartCount",
  "popularity",
  "name",
] as const;
export type GenreOrderField = (typeof GENRE_ORDER_FIELDS)[number];

export const genresRequestSchema = z.object({
  page,
  pageSize,
  dir,
  search,
  order: z.enum(GENRE_ORDER_FIELDS).default("songCount"),
});
export type GenresRequest = z.infer<typeof genresRequestSchema>;
