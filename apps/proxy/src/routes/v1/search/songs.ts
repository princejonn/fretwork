import { searchRequestSchema } from "@fretwork/contract";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../../types/context.js";
import { searchHandler } from "../../../features/search/handlers/search-handler.js";

// The unified song search (rich body: query + all filters + sort). Cached per validated body for 60s;
// no-op cache outside prod. Part of the /v1/search/* family — all POST for consistent, richer bodies.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(searchRequestSchema),
  useCache("60s", "public"),
  useHandler(searchHandler),
];
