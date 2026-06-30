import { z } from "zod";

/** Single album by id — the :albumId path param, validated on ctx.data. */
export const albumRequestSchema = z.object({
  albumId: z.string().min(1),
});
export type AlbumRequest = z.infer<typeof albumRequestSchema>;
