import { useCache, useHandler, useSchema } from "@lindorm/pylon";
import { authorRequestSchema } from "../../../../features/browse/schemas/author-request.js";
import { authorHandler } from "../../../../features/browse/handlers/author-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// GET /v1/authors/:authorId — a single author.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(authorRequestSchema),
  useCache("1d", "public"),
  useHandler(authorHandler),
];
