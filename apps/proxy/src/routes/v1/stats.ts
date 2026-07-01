import { useHandler, useSchema } from "@lindorm/pylon";
import { statsRequestSchema } from "../../features/stats/schemas/stats-request.js";
import { statsHandler } from "../../features/stats/handlers/stats-handler.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// GET /v1/stats — catalog totals.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(statsRequestSchema),
  useHandler(statsHandler),
];
