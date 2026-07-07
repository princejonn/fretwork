import { useCache, useHandler } from "@lindorm/pylon";
import { allAuthorsHandler } from "../../features/browse/handlers/all-authors-handler.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// GET /v1/authors-all — every author, flat + cached 1d (the settings picker filters client-side). A
// sibling path, not /v1/authors/all — that would collide with the :authorId route. The cache no-ops
// outside prod (pylon `cache.enabled`), so dev always serves fresh.
export const GET: Array<ServerHttpMiddleware> = [
  useCache("1d", "public"),
  useHandler(allAuthorsHandler),
];
