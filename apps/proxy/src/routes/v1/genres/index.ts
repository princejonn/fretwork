import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { genresRequestSchema } from "../../../features/browse/schemas/genres-request.js";
import { genresHandler } from "../../../features/browse/handlers/genres-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genresRequestSchema),
  useCache("1d", "public"),
  useHandler(genresHandler),
];
