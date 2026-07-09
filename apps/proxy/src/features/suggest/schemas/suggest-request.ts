import { SUGGEST_KINDS } from "@fretwork/contract";
import { z } from "zod";

/**
 * `GET /v1/suggest/:kind?q=…&limit=…` — `kind` from the path, `q` (≥2 chars) + `limit` from the query.
 * proxy-internal validation (pylon merges + coerces path/query into `ctx.data` before this runs).
 */
export const suggestRequestSchema = z.object({
  kind: z.enum(SUGGEST_KINDS),
  q: z.string().trim().min(2).max(100),
  limit: z.number().int().min(1).max(50).default(20),
});
export type SuggestRequest = z.infer<typeof suggestRequestSchema>;
