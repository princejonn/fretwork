import { z } from "zod";
import {
  dir,
  page,
  pageSize,
  requiredAuthors,
  requiredInstruments,
} from "./list-params.js";

/**
 * `GET /v1/artists/:artistId/genres` — genres the artist has songs in. Ordered
 * by the artist-scoped song count (the only sortable column on the junction);
 * `dir` flips it. `artistId` comes from the path param.
 */
export const artistGenresRequestSchema = z.object({
  artistId: z.string().min(1),
  page,
  pageSize,
  dir,
  requiredInstruments,
  requiredAuthors,
});
export type ArtistGenresRequest = z.infer<typeof artistGenresRequestSchema>;
