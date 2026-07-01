import { z } from "zod";
import { page, pageSize } from "./list-params.js";

/** `GET /v1/charts/recent` — the newest-updated charts, no other input. */
export const recentChartsRequestSchema = z.object({
  page,
  pageSize,
});
export type RecentChartsRequest = z.infer<typeof recentChartsRequestSchema>;
