import { z } from "zod";

/** Single song by its songKey — the :songKey path param, validated on ctx.data. */
export const songRequestSchema = z.object({
  songKey: z.string().min(1),
});
export type SongRequest = z.infer<typeof songRequestSchema>;
