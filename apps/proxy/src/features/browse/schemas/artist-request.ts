import { z } from "zod";

/** Single artist by id — the :artistId path param, validated on ctx.data. */
export const artistRequestSchema = z.object({
  artistId: z.string().min(1),
});
export type ArtistRequest = z.infer<typeof artistRequestSchema>;
