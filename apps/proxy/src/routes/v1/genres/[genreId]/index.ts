import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { genreRequestSchema } from "../../../../features/browse/schemas/genre-request.js";
import { genreHandler } from "../../../../features/browse/handlers/genre-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/genres/:genreId — the genreId path param is validated onto ctx.data.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genreRequestSchema),
  useCache("1d", "public"),
  useHandler(genreHandler),
];
