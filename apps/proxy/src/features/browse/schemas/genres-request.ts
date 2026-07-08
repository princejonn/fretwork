import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  search,
} from "./list-params.js";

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
  search,
  requiredInstruments,
  requiredAuthors,
  sort: makeSortSchema(GENRE_ORDER_FIELDS, [{ field: "songCount", dir: "desc" }]),
});
export type GenresRequest = z.infer<typeof genresRequestSchema>;
