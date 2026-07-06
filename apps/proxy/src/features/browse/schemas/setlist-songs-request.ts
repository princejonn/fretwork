import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import { page, pageSize } from "./list-params.js";

export const SETLIST_SONG_ORDER_FIELDS = ["name", "artist"] as const;
export type SetlistSongOrderField = (typeof SETLIST_SONG_ORDER_FIELDS)[number];

/**
 * `GET /v1/setlists/:setlistId/songs` — the setlist's tracklist (memberships,
 * incl. uncharted "missing" entries). For a parent the songs are the union of
 * its children; for a child/leaf they're direct. `setlistId` is a path param.
 */
export const setlistSongsRequestSchema = z.object({
  setlistId: z.string().min(1),
  page,
  pageSize,
  sort: makeSortSchema(SETLIST_SONG_ORDER_FIELDS, [{ field: "name", dir: "asc" }]),
});
export type SetlistSongsRequest = z.infer<typeof setlistSongsRequestSchema>;
