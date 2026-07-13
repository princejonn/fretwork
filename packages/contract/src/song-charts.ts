import { z } from "zod";
import { songChartSchema } from "./search-response.js";

/**
 * `POST /v1/songs/charts` request — resolve full charts (download URLs) for a batch of songs by id.
 * The bulk-download flow enumerates a collection (album/artist/setlist), excludes songs already
 * installed locally, then asks for exactly the not-owned songs so the client can run the per-user
 * chart pick + download. Capped at 200 ids (same ceiling as a page); the client chunks larger sets.
 */
export const songChartsRequestSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
});
export type SongChartsRequest = z.infer<typeof songChartsRequestSchema>;

/**
 * One song's downloadable charts — the tight slice bulk download needs: `name`/`artist` feed the
 * file-naming template, the full `charts` feed the pick + carry the `downloadUrl`. Unknown ids are
 * simply absent from the response (no error).
 */
export const songDownloadSchema = z.object({
  id: z.string(),
  name: z.string(),
  artist: z.string(),
  charts: z.array(songChartSchema),
});
export type SongDownload = z.infer<typeof songDownloadSchema>;

export const songChartsResponseSchema = z.array(songDownloadSchema);
export type SongChartsResponse = z.infer<typeof songChartsResponseSchema>;
