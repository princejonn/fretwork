import { albumsRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { albumsHandler } from "../../features/browse/albums-handler.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

export const POST: Array<ServerHttpMiddleware> = [
  useSchema(albumsRequestSchema),
  useHandler(albumsHandler),
];
