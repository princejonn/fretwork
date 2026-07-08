import { albumsRequestSchema } from "../../../../features/browse/schemas/albums-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { albumsHandler } from "../../../../features/browse/handlers/albums-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/artists/:artistId/albums — albumsHandler reads the artistId path param.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(albumsRequestSchema),
  useCache("1d", "public"),
  useHandler(albumsHandler),
];
