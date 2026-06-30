import { z } from "zod";

/**
 * `GET /v1/setlists/:setlistId` — one setlist plus its children. `setlistId`
 * comes from the path param.
 */
export const setlistRequestSchema = z.object({
  setlistId: z.string().min(1),
});
export type SetlistRequest = z.infer<typeof setlistRequestSchema>;
