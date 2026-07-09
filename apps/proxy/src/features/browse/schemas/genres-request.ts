import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  search,
  prefix,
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
  prefix,
  requiredInstruments,
  requiredAuthors,
  // Empty fallback = "no explicit sort": the handler ranks by relevance (when searching) or applies
  // the default songCount-desc order.
  sort: makeSortSchema(GENRE_ORDER_FIELDS, []),
});
export type GenresRequest = z.infer<typeof genresRequestSchema>;
