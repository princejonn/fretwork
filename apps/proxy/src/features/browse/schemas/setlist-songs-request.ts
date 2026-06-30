import { z } from "zod";
import { dir, page, pageSize } from "./list-params.js";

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
  dir: dir.default("asc"),
  order: z.enum(SETLIST_SONG_ORDER_FIELDS).default("name"),
});
export type SetlistSongsRequest = z.infer<typeof setlistSongsRequestSchema>;
