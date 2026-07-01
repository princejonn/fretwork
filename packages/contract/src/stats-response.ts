import { z } from "zod";

/** Catalog totals for a landing page / dashboard. */
export const catalogStatsSchema = z.object({
  songs: z.number(),
  charts: z.number(),
  authors: z.number(),
  officialAuthors: z.number(),
  artists: z.number(),
  albums: z.number(),
  genres: z.number(),
  setlists: z.number(),
});
export type CatalogStats = z.infer<typeof catalogStatsSchema>;
