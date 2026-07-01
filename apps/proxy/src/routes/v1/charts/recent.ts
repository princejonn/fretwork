import { useHandler, useSchema } from "@lindorm/pylon";
import { recentChartsRequestSchema } from "../../../features/browse/schemas/recent-charts-request.js";
import { recentChartsHandler } from "../../../features/browse/handlers/recent-charts-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /v1/charts/recent — the newest-updated charts.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(recentChartsRequestSchema),
  useHandler(recentChartsHandler),
];
