import { genreSongsRequestSchema } from "../../../../features/browse/schemas/genre-songs-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { genreSongsHandler } from "../../../../features/browse/handlers/genre-songs-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/genres/:genreId/songs — songs in the genre (lightweight, no charts).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genreSongsRequestSchema),
  useCache("1d", "public"),
  useHandler(genreSongsHandler),
];
