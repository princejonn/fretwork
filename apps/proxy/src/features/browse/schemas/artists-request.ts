import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredDifficulties,
  requiredInstruments,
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
  prefix,
  requiredInstruments,
  requiredAuthors,
  requiredDifficulties,
  // Empty fallback = "no explicit sort" — the handler applies the default songCount-desc order (or
  // the required-filter path). Free-text search lives on /v1/search/*, not browse.
  sort: makeSortSchema(ARTIST_ORDER_FIELDS, []),
});
export type ArtistsRequest = z.infer<typeof artistsRequestSchema>;
