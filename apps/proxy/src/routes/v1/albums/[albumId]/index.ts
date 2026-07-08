import { albumRequestSchema } from "../../../../features/browse/schemas/album-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { albumHandler } from "../../../../features/browse/handlers/album-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/albums/:albumId — the albumId path param is validated onto ctx.data.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(albumRequestSchema),
  useCache("1d", "public"),
  useHandler(albumHandler),
];
