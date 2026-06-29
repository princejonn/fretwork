import { artistsRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { artistsHandler } from "../../features/browse/artists-handler.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

export const POST: Array<ServerHttpMiddleware> = [
  useSchema(artistsRequestSchema),
  useHandler(artistsHandler),
];
