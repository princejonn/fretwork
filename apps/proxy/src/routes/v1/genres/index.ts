import { useHandler, useSchema } from "@lindorm/pylon";
import { genresRequestSchema } from "../../../features/browse/browse-request.js";
import { genresHandler } from "../../../features/browse/genres-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

export const GET: Array<ServerHttpMiddleware> = [
  useSchema(genresRequestSchema),
  useHandler(genresHandler),
];
