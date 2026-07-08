import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { albumSongsHandler } from "../../../../features/browse/handlers/album-songs-handler.js";
import { albumSongsRequestSchema } from "../../../../features/browse/schemas/album-songs-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/albums/:albumId/songs — songs on the album (lightweight, no charts).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(albumSongsRequestSchema),
  useCache("1d", "public"),
  useHandler(albumSongsHandler),
];
