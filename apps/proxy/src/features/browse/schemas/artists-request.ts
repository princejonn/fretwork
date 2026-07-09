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

export const ARTIST_ORDER_FIELDS = [
  "songCount",
  "albumCount",
  "popularity",
  "name",
] as const;
export type ArtistOrderField = (typeof ARTIST_ORDER_FIELDS)[number];

export const artistsRequestSchema = z.object({
  page,
  pageSize,
  search,
  prefix,
  requiredInstruments,
  requiredAuthors,
  // Empty fallback = "no explicit sort": the handler ranks by relevance (when searching) or applies
  // the default songCount-desc order.
  sort: makeSortSchema(ARTIST_ORDER_FIELDS, []),
});
export type ArtistsRequest = z.infer<typeof artistsRequestSchema>;
