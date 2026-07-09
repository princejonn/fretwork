import { dimensionSearchRequestSchema } from "@fretwork/contract";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../../types/context.js";
import { searchGenresHandler } from "../../../features/search/handlers/search-genres-handler.js";

// Relevance name-search over genres (pure — no settings filter). POST like the rest of /v1/search/*.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(dimensionSearchRequestSchema),
  useCache("60s", "public"),
  useHandler(searchGenresHandler),
];
