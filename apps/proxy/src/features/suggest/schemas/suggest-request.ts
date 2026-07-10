import { SUGGEST_KINDS } from "@fretwork/contract";
import { z } from "zod";

/**
 * `GET /v1/suggest/:kind` — two modes: **typeahead** (`?q=` ≥2 chars, the autocomplete) OR
 * **resolve-by-id** (`?ids=` CSV, to hydrate chip names from an id-only search URL). `kind` from the
 * path; pylon merges + coerces path/query into `ctx.data` before this runs.
 */
export const suggestRequestSchema = z
  .object({
    kind: z.enum(SUGGEST_KINDS),
    q: z.string().trim().min(2).max(100).optional(),
    ids: z
      .string()
      .trim()
      .optional()
      .transform((s) =>
        s
          ? s
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean)
          : [],
      ),
    limit: z.number().int().min(1).max(50).default(20),
  })
  .refine((d) => d.q != null || d.ids.length > 0, {
    message: "provide `q` (typeahead) or `ids` (resolve)",
  });
export type SuggestRequest = z.infer<typeof suggestRequestSchema>;
