import { z } from "zod";

/** The typeahead kinds the autocomplete endpoint suggests. `source` = chart pack name (no entity of
 *  its own — its `id` IS the pack name). */
export const SUGGEST_KINDS = ["artist", "album", "genre", "author", "source"] as const;
export type SuggestKind = (typeof SUGGEST_KINDS)[number];

/** One typeahead suggestion: the entity `id` (search filters by id — precise + indexed; for `source`
 *  the id IS the pack name), the display `name`, and a `songs` count for the label + ranking (for
 *  `author` this is its chart count — the closest stored measure). `official` is only set for `author`
 *  (an official studio like Harmonix/Neversoft) — the settings picker keeps it for the chart pick. */
export const suggestItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  songs: z.number().int(),
  official: z.boolean().optional(),
});
export type SuggestItem = z.infer<typeof suggestItemSchema>;

/** `GET /v1/suggest/:kind?q=…&limit=…` — a lean typeahead, ranked by popularity. Shared by the search
 *  page's multi-select autocompletes and (eventually) the settings author picker. */
export const suggestResponseSchema = z.array(suggestItemSchema);
export type SuggestResponse = z.infer<typeof suggestResponseSchema>;
