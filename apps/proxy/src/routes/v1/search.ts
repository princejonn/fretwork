import { searchRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../types/context.js";
import { searchHandler } from "../../features/search/search-handler.js";

export const POST: Array<ServerHttpMiddleware> = [
  useSchema(searchRequestSchema),
  useHandler(searchHandler),
];
