import { useHandler } from "@lindorm/pylon";
import { allAuthorsHandler } from "../../features/browse/handlers/all-authors-handler.js";
import { prodCache } from "../../pylon/prod-cache.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// GET /v1/authors-all — every author, flat + cached 1d in prod (the settings picker filters
// client-side). A sibling path, not /v1/authors/all — that would collide with the :authorId route.
export const GET: Array<ServerHttpMiddleware> = [
  prodCache("1d", "public"),
  useHandler(allAuthorsHandler),
];
