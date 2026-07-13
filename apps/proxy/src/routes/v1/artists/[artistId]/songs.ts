import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { artistSongsHandler } from "../../../../features/browse/handlers/artist-songs-handler.js";
import { artistSongsRequestSchema } from "../../../../features/browse/schemas/artist-songs-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/artists/:artistId/songs — songs by the artist (lightweight, no charts).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(artistSongsRequestSchema),
  useCache("1d", "public"),
  useHandler(artistSongsHandler),
];
