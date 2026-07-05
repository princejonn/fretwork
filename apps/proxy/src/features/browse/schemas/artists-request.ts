import { z } from "zod";
import { dir, page, pageSize, search } from "./list-params.js";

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
  dir,
  search,
  order: z.enum(ARTIST_ORDER_FIELDS).default("songCount"),
});
export type ArtistsRequest = z.infer<typeof artistsRequestSchema>;
