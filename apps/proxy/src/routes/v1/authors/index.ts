import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { authorsRequestSchema } from "../../../features/browse/schemas/authors-request.js";
import { authorsHandler } from "../../../features/browse/handlers/authors-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /v1/authors — the author (charter) browse list.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(authorsRequestSchema),
  useCache("1d", "public"),
  useHandler(authorsHandler),
];
