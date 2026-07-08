import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { authorSongsRequestSchema } from "../../../../features/browse/schemas/author-songs-request.js";
import { authorSongsHandler } from "../../../../features/browse/handlers/author-songs-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/authors/:authorId/songs — distinct songs this author has charted.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(authorSongsRequestSchema),
  useCache("1d", "public"),
  useHandler(authorSongsHandler),
];
