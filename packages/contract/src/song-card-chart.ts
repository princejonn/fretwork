import { z } from "zod";

/**
 * The narrow per-chart data a SONG CARD needs to resolve "which chart we'd auto-download and what
 * instruments it gives" client-side (the pick is settings-based, so it must run on the client). A
 * lean subset of the full chart — no download urls / hashes / flags — carried by the LIST endpoints
 * (search, album/genre/setlist/festival/recent) so every song card can show its instrument row.
 * The full chart detail stays on `/v1/songs/:id`.
 */
export const songCardChartSchema = z.object({
  /** Charted instruments (keys resolved to icons via `/config`), each with the difficulty tiers it
   *  charts (config keys easy/medium/hard/expert; canonical order in {@link DIFFICULTY_ORDER}) and
   *  its intensity `rating` (enchor `diff_*`, 0–6, null = unknown) — for the card's difficulty badge,
   *  the per-instrument difficulty require in the chart pick, and the per-instrument intensity popover. */
  instruments: z.array(
    z.object({
      instrument: z.string(),
      difficulties: z.array(z.string()).default([]),
      rating: z.number().nullable().default(null),
    }),
  ),
  /** Author credits, position-ordered (index 0 = primary). */
  authors: z.array(z.string()),
  /** Any author is an official studio. */
  official: z.boolean(),
  /** Version- and rename-proof content fingerprint (see `@fretwork/core` `chartFingerprint`) — lets a
   *  song card show an "in your library" badge by matching the desktop scan's installed set. Same key
   *  the full {@link import("./search-response.js").songChartSchema} carries. */
  contentKey: z.string(),
  /** Problem severity counts, for the pick's tiebreak (fewer errors → warnings → info). */
  issues: z.array(
    z.object({
      severity: z.enum(["error", "warning", "info"]),
      count: z.number().int(),
    }),
  ),
});
export type SongCardChart = z.infer<typeof songCardChartSchema>;
