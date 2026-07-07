import { z } from "zod";
import { paginatedSchema, type Paginated } from "./pagination.js";
import { songCardChartSchema } from "./song-card-chart.js";

/**
 * A recently-updated chart — the "what's new" feed. Carries the song for display,
 * its author credits (+ whether any is an official studio), and downloadUrl/modifiedAt
 * for download + recency.
 */
export const recentChartSchema = z.object({
  chartId: z.string(),
  downloadUrl: z.string(),
  source: z.string().nullable(),
  modifiedAt: z.string(), // ISO
  songId: z.string(), // the song's lindorm id — for linking to the song detail page
  songKey: z.string(),
  name: z.string(),
  artist: z.string(),
  artUrl: z.string().nullable(),
  authors: z.array(z.string()),
  official: z.boolean(),
  /** Whether a 30s preview exists for the song (clip served by `/v1/songs/:id/preview`). */
  hasPreview: z.boolean().default(false),
  /** Narrow per-chart data for the card's instrument row (see {@link songCardChartSchema}). */
  charts: z.array(songCardChartSchema).default([]),
});
export type RecentChart = z.infer<typeof recentChartSchema>;
export const recentChartsResponseSchema = paginatedSchema(recentChartSchema);
export type RecentChartsResponse = Paginated<RecentChart>;
