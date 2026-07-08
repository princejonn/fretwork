import { genreArtistsRequestSchema } from "../../../../features/browse/schemas/genre-artists-request.js";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { genreArtistsHandler } from "../../../../features/browse/handlers/genre-artists-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/genres/:genreId/artists — artists with a song in the genre.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genreArtistsRequestSchema),
  useCache("1d", "public"),
  useHandler(genreArtistsHandler),
];
