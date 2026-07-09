import { dimensionSearchRequestSchema } from "@fretwork/contract";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../../types/context.js";
import { searchArtistsHandler } from "../../../features/search/handlers/search-artists-handler.js";

// Relevance name-search over artists (pure — no settings filter). POST like the rest of /v1/search/*.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(dimensionSearchRequestSchema),
  useCache("60s", "public"),
  useHandler(searchArtistsHandler),
];
