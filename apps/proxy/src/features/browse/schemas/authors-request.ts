import { makeSortSchema } from "@fretwork/contract";
import { z } from "zod";
import { page, pageSize, search } from "./list-params.js";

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
  sort: makeSortSchema(AUTHOR_ORDER_FIELDS, [{ field: "chartCount", dir: "desc" }]),
  official: z.boolean().optional(),
  search,
});
export type AuthorsRequest = z.infer<typeof authorsRequestSchema>;
