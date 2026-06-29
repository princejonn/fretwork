import { genresRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { genresHandler } from "../../features/browse/genres-handler.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

export const POST: Array<ServerHttpMiddleware> = [
  useSchema(genresRequestSchema),
  useHandler(genresHandler),
];
