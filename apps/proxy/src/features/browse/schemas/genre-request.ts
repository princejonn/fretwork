import { z } from "zod";

/** Single genre by id — the :genreId path param, validated on ctx.data. */
export const genreRequestSchema = z.object({
  genreId: z.string().min(1),
});
export type GenreRequest = z.infer<typeof genreRequestSchema>;
