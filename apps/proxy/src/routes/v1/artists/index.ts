import { artistsRequestSchema } from "../../../features/browse/schemas/artists-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { artistsHandler } from "../../../features/browse/handlers/artists-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

export const GET: Array<ServerHttpMiddleware> = [
  useSchema(artistsRequestSchema),
  useCache("1d", "public"),
  useHandler(artistsHandler),
];
