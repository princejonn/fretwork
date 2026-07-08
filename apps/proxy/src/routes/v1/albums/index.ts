import { albumsRequestSchema } from "../../../features/browse/schemas/albums-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { albumsHandler } from "../../../features/browse/handlers/albums-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

export const GET: Array<ServerHttpMiddleware> = [
  useSchema(albumsRequestSchema),
  useCache("1d", "public"),
  useHandler(albumsHandler),
];
