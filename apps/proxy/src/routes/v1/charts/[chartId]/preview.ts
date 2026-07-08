import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { chartPreviewHandler } from "../../../../features/search/handlers/chart-preview-handler.js";
import { chartRequestSchema } from "../../../../features/search/schemas/chart-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/charts/:chartId/preview — the lean chart-preview-player payload (.sng URL + title/art +
// playable instruments). The client picks which instrument/difficulty to render from settings.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(chartRequestSchema),
  useCache("1d", "public"),
  useHandler(chartPreviewHandler),
];
