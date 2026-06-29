import { albumsRequestSchema } from "../../../features/browse/browse-request.js";
import { useHandler, useSchema } from "@lindorm/pylon";
import { albumsHandler } from "../../../features/browse/albums-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

export const GET: Array<ServerHttpMiddleware> = [
  useSchema(albumsRequestSchema),
  useHandler(albumsHandler),
];
