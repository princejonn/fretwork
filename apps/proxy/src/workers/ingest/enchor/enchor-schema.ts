import { z } from "zod";

/**
 * Minimal validation of the `/search/advanced` envelope — just the fields the
 * scanner reads to page and dedupe. Unknown fields are stripped from the parsed
 * value (we don't use it for storage), but the raw-capture middleware persists
 * the response verbatim, so nothing is lost on disk.
 */
export const enchorSearchResponseSchema = z.object({
  found: z.number(),
  data: z.array(z.object({ chartId: z.number() })),
});

export type EnchorSearchResponse = z.infer<typeof enchorSearchResponseSchema>;
