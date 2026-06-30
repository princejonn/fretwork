import { useHandler, useSchema } from "@lindorm/pylon";
import { genreRequestSchema } from "../../../features/browse/browse-request.js";
import { genreHandler } from "../../../features/browse/genre-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /v1/genres/:genreId — the genreId path param is validated onto ctx.data.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genreRequestSchema),
  useHandler(genreHandler),
];
