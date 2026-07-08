import { genreAlbumsRequestSchema } from "../../../../features/browse/schemas/genre-albums-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { genreAlbumsHandler } from "../../../../features/browse/handlers/genre-albums-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/genres/:genreId/albums — albums with a song in the genre.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genreAlbumsRequestSchema),
  useCache("1d", "public"),
  useHandler(genreAlbumsHandler),
];
