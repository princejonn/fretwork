import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import { page, pageSize, search } from "./list-params.js";

export const SETLIST_ORDER_FIELDS = [
  "displayOrder",
  "songCount",
  "popularity",
  "name",
] as const;
export type SetlistOrderField = (typeof SETLIST_ORDER_FIELDS)[number];

/**
 * `GET /v1/setlists` — the top-level setlist browse list (parents + standalone
 * leaves; children are reached via the detail endpoint). Ordered by curation
 * (displayOrder, default), songCount, or name.
 */
export const setlistsRequestSchema = z.object({
  page,
  pageSize,
  search,
  sort: makeSortSchema(SETLIST_ORDER_FIELDS, [{ field: "displayOrder", dir: "asc" }]),
  // Scope to one category (e.g. "festival" for the festival page); omitted = the games + community
  // browse, which excludes festival. Empty setlists (songCount 0) are always hidden.
  category: z.string().trim().min(1).optional(),
});
export type SetlistsRequest = z.infer<typeof setlistsRequestSchema>;
