import { searchRequestSchema } from "@fretwork/contract";
import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../types/context.js";
import { searchHandler } from "../../features/search/handlers/search-handler.js";

// Search is public, read-only data — cache the response per page (the key folds in the validated
// body incl. page/pageSize) for 60s. `useCache` runs after useSchema (it reads ctx.data) and
// short-circuits the handler on a hit; outside prod it no-ops (pylon `cache.enabled`) so dev is fresh.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(searchRequestSchema),
  useCache("60s", "public"),
  useHandler(searchHandler),
];
