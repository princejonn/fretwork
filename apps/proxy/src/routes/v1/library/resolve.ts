import { libraryResolveRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { resolveLibraryHandler } from "../../../features/library/handlers/resolve-library-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// POST — resolve a desktop library scan manifest to owned song/chart ids. Not cached: the body is a
// per-user manifest, so a cache would rarely hit.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(libraryResolveRequestSchema),
  useHandler(resolveLibraryHandler),
];
