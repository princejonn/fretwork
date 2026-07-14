import { libraryLyricsAvailableRequestSchema } from "@fretwork/contract";
import { useHandler, useSchema } from "@lindorm/pylon";
import { libraryLyricsAvailableHandler } from "../../../../features/library/handlers/library-lyrics-available-handler.js";
import type { ServerHttpMiddleware } from "../../../../types/context.js";

// POST — of these owned songs, which can we actually inject lyrics into? Ids only, no LRC. The desktop
// Library calls this on load so its "Add lyrics (N)" action only appears when there's something real to
// do, with a truthful N. Not cached, like every /v1/library/* route: the body is one user's library.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(libraryLyricsAvailableRequestSchema),
  useHandler(libraryLyricsAvailableHandler),
];
