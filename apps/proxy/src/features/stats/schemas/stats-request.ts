import { z } from "zod";

/** `GET /v1/stats` — no input. */
export const statsRequestSchema = z.object({});
export type StatsRequest = z.infer<typeof statsRequestSchema>;
