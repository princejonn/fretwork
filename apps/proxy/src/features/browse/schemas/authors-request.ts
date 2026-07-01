import { z } from "zod";
import { dir, page, pageSize } from "./list-params.js";

export const AUTHOR_ORDER_FIELDS = ["chartCount", "name"] as const;
export type AuthorOrderField = (typeof AUTHOR_ORDER_FIELDS)[number];

/**
 * `GET /v1/authors` — the author (charter) browse list, ordered by chartCount
 * (default) or name. `official` narrows to the official authors (Harmonix /
 * Neversoft) or the community charters.
 */
export const authorsRequestSchema = z.object({
  page,
  pageSize,
  dir,
  order: z.enum(AUTHOR_ORDER_FIELDS).default("chartCount"),
  official: z.boolean().optional(),
});
export type AuthorsRequest = z.infer<typeof authorsRequestSchema>;
