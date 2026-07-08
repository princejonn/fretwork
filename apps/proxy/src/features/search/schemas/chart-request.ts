import { z } from "zod";

/** Single chart by its lindorm id — the :chartId path param, validated on ctx.data. */
export const chartRequestSchema = z.object({
  chartId: z.string().min(1),
});
export type ChartRequest = z.infer<typeof chartRequestSchema>;
