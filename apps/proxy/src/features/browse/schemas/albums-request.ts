import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import {
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
  search,
} from "./list-params.js";

export const ALBUM_ORDER_FIELDS = ["songCount", "year", "popularity", "name"] as const;
export type AlbumOrderField = (typeof ALBUM_ORDER_FIELDS)[number];

// Album list query — one shape for the global list and for an artist's albums.
// `artistId` comes from the /v1/artists/:artistId/albums path param (pylon merges
// it into ctx.data); absent for the global list.
export const albumsRequestSchema = z.object({
  page,
  pageSize,
  search,
  requiredInstruments,
  requiredAuthors,
  sort: makeSortSchema(ALBUM_ORDER_FIELDS, [{ field: "songCount", dir: "desc" }]),
  artistId: z.string().min(1).optional(),
});
export type AlbumsRequest = z.infer<typeof albumsRequestSchema>;
