import { artistGenresRequestSchema } from "../../../../features/browse/schemas/artist-genres-request.js";
import { useHandler, useSchema } from "@lindorm/pylon";
import { artistGenresHandler } from "../../../../features/browse/handlers/artist-genres-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/artists/:artistId/genres — genres the artist has songs in.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(artistGenresRequestSchema),
  useHandler(artistGenresHandler),
];
