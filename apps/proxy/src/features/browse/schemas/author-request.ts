import { z } from "zod";

/** `GET /v1/authors/:authorId` — a single author by id. */
export const authorRequestSchema = z.object({
  authorId: z.string().min(1),
});
export type AuthorRequest = z.infer<typeof authorRequestSchema>;
