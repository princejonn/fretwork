import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { suggestHandler } from "../../../../features/suggest/handlers/suggest-handler.js";
import { suggestRequestSchema } from "../../../../features/suggest/schemas/suggest-request.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/suggest/:kind?q=&limit= — typeahead names for the search page autocompletes. Cached (names
// shift slowly; keyed on kind + q + limit) — popular prefixes serve from cache.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(suggestRequestSchema),
  useCache("1h", "public"),
  useHandler(suggestHandler),
];
