import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { setlistsRequestSchema } from "../../../features/browse/schemas/setlists-request.js";
import { setlistsHandler } from "../../../features/browse/handlers/setlists-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /v1/setlists — top-level setlists (parents + standalone leaves).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(setlistsRequestSchema),
  useCache("1d", "public"),
  useHandler(setlistsHandler),
];
