import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  search,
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
  requiredInstruments,
  requiredAuthors,
  sort: makeSortSchema(ARTIST_ORDER_FIELDS, [{ field: "songCount", dir: "desc" }]),
});
export type ArtistsRequest = z.infer<typeof artistsRequestSchema>;
