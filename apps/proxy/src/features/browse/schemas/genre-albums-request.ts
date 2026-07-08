import { z } from "zod";
import {
  dir,
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
} from "./list-params.js";

/**
 * `GET /v1/genres/:genreId/albums` — albums with ≥1 song in the genre. Ordered
 * by the genre-scoped song count (the only sortable column on the junction);
 * `dir` flips it. `genreId` comes from the path param.
 */
export const genreAlbumsRequestSchema = z.object({
  genreId: z.string().min(1),
  page,
  pageSize,
  dir,
  requiredInstruments,
  requiredAuthors,
});
export type GenreAlbumsRequest = z.infer<typeof genreAlbumsRequestSchema>;
