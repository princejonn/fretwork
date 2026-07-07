import { searchRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../../types/context.js";
import { searchHandler } from "../../features/search/handlers/search-handler.js";
import { prodCache } from "../../pylon/prod-cache.js";

// Search is public, read-only data — cache the response per page (the key folds in the validated
// body incl. page/pageSize) for 60s in prod. prodCache runs after useSchema (it reads ctx.data) and
// short-circuits the handler on a hit; in dev it bypasses so responses are always fresh.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(searchRequestSchema),
  prodCache("60s", "public"),
  useHandler(searchHandler),
];
