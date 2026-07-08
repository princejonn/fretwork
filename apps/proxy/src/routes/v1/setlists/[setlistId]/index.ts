import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { setlistRequestSchema } from "../../../../features/browse/schemas/setlist-request.js";
import { setlistHandler } from "../../../../features/browse/handlers/setlist-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/setlists/:setlistId — one setlist plus its children.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(setlistRequestSchema),
  useCache("1d", "public"),
  useHandler(setlistHandler),
];
