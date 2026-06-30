import { useHandler, useSchema } from "@lindorm/pylon";
import { artistHandler } from "../../../../features/browse/handlers/artist-handler.js";
import { artistRequestSchema } from "../../../../features/browse/schemas/artist-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/artists/:artistId — the artistId path param is validated onto ctx.data.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(artistRequestSchema),
  useHandler(artistHandler),
];
