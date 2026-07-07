import { z } from "zod";

/** Single song by its lindorm id — the :songId path param, validated on ctx.data. */
export const songRequestSchema = z.object({
  songId: z.string().min(1),
});
export type SongRequest = z.infer<typeof songRequestSchema>;
